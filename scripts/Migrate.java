import java.sql.*;
import java.util.*;
import java.nio.file.*;
import java.util.regex.*;

/** Offline copy from a trusted, stopped H2 database into a fresh PostgreSQL database. */
public class Migrate {
    static String required(String key) {
        var value=System.getenv(key);
        if (value==null || value.isBlank()) throw new IllegalArgumentException("Missing "+key);
        return value;
    }
    static long count(Connection db,String table) throws SQLException {
        try(var s=db.createStatement();var r=s.executeQuery("select count(*) from "+table)) {
            r.next();return r.getLong(1);
        }
    }
    static void copy(Connection from, Connection to, String table) throws SQLException {
        if (count(to,table)!=0) throw new IllegalStateException("Destination not empty: "+table);
        try(var read=from.createStatement(); var rows=read.executeQuery("select * from "+table)) {
            var meta=rows.getMetaData();
            var columns=new ArrayList<String>();
            String identity=null;
            for (int i=1;i<=meta.getColumnCount();i++) {
                String name=meta.getColumnName(i).toLowerCase(Locale.ROOT);
                if (!name.matches("[a-z_]+")) throw new IllegalStateException("Unexpected column");
                columns.add(name);
                if (meta.isAutoIncrement(i)) identity=name;
            }
            String sql="insert into "+table+" ("+String.join(",",columns)+") overriding system value values ("+
                String.join(",",Collections.nCopies(columns.size(),"?"))+")";
            long total=0;
            try(var insert=to.prepareStatement(sql)) {
                while(rows.next()) {
                    for(int i=1;i<=columns.size();i++) {
                        Object v=switch(meta.getColumnType(i)) {
                            case Types.CLOB -> rows.getString(i);
                            case Types.TIMESTAMP -> rows.getObject(i,java.time.LocalDateTime.class);
                            case Types.TIMESTAMP_WITH_TIMEZONE -> rows.getObject(i,java.time.OffsetDateTime.class);
                            default -> rows.getObject(i);
                        };
                        insert.setObject(i,v);
                    }
                    insert.addBatch();
                    if (++total%250==0) insert.executeBatch();
                }
                if (total%250!=0) insert.executeBatch();
            }
            if (total!=count(to,table) || total!=count(from,table)) throw new IllegalStateException("Count mismatch: "+table);
            if (identity!=null && total>0) {
                try(var statement=to.createStatement(); var result=statement.executeQuery("select max("+identity+") from "+table)) {
                    result.next();
                    long next=Math.addExact(result.getLong(1),1);
                    statement.execute("alter table "+table+" alter column "+identity+" restart with "+next);
                }
            }
            System.out.println(table+" "+total);
        }
    }
    public static void main(String[] args) throws Exception {
        boolean commit=Arrays.equals(args,new String[]{"--commit"});
        if (!commit && args.length!=0) throw new IllegalArgumentException("Only --commit is supported");
        var file=Path.of(required("H2_FILE")).toRealPath().toString();
        if (!file.endsWith(".mv.db") || file.contains(";")) throw new IllegalArgumentException("Expected .mv.db");
        var url=required("PG_URL");
        if (!url.startsWith("jdbc:postgresql://")) throw new IllegalArgumentException("Expected PostgreSQL");
        var schema=Files.readString(Path.of("backend/src/main/resources/schema.sql"));
        var tables=Pattern.compile("(?i)create table if not exists ([a-z_]+)").matcher(schema).results().map(m->m.group(1)).toList();
        if (tables.isEmpty()) throw new IllegalStateException("No tables");
        try(var from=DriverManager.getConnection("jdbc:h2:file:"+file.substring(0,file.length()-6)+";IFEXISTS=TRUE;ACCESS_MODE_DATA=r",
                System.getenv().getOrDefault("H2_USER","sa"),System.getenv().getOrDefault("H2_PASSWORD",""));
            var to=DriverManager.getConnection(url,required("PG_USER"),required("PG_PASSWORD"))) {
            to.setAutoCommit(false);
            try(var s=to.createStatement()) {
                s.execute("set local search_path to public");
                try(var existing=s.executeQuery("select 1 from information_schema.tables where table_schema='public' limit 1")) {
                    if(existing.next()) throw new IllegalStateException("Use a fresh database with an empty public schema");
                }
                try(var sources=from.createStatement();var names=sources.executeQuery("select table_name from information_schema.tables where table_schema='PUBLIC' and table_type='BASE TABLE'")) {
                    while(names.next()) if(!tables.contains(names.getString(1).toLowerCase(Locale.ROOT)))
                        throw new IllegalStateException("Unmapped H2 table. Review before migration.");
                }
                s.execute(schema);
                for(var table:tables) copy(from,to,table);
                if(commit) to.commit(); else to.rollback();
                System.out.println(commit?"Migration committed":"Rehearsal complete. Rolled back.");
            } catch(Exception e) { to.rollback();throw e; }
        }
    }
}
