package com.codekarke.learning;

import jakarta.servlet.http.*;
import java.net.*;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.time.Duration;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.Pbkdf2PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.*;

@RestController
@RequestMapping("/api/account/identity")
class IdentityController {
    private final JdbcTemplate db;
    private final AccountController accounts;
    private final ObjectMapper json;
    private final Environment env;
    private final SecureRandom random = new SecureRandom();
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build();
    private final Pbkdf2PasswordEncoder encoder = Pbkdf2PasswordEncoder.defaultsForSpringSecurity_v5_8();

    IdentityController(JdbcTemplate db,AccountController accounts,ObjectMapper json,Environment env) {
        this.db=db;
        this.accounts=accounts;
        this.json=json;
        this.env=env;
    }

    private String config(String key) { return env.getProperty(key,"").strip(); }
    private boolean google() {
        String redirect=config("GOOGLE_REDIRECT_URI");
        return !config("GOOGLE_CLIENT_ID").isEmpty() && !config("GOOGLE_CLIENT_SECRET").isEmpty()
            && redirect.matches("(https://[a-zA-Z0-9.-]+|http://(localhost|127[.]0[.]0[.]1))(:[0-9]+)?/");
    }
    private boolean mail() { return !config("RESEND_API_KEY").isEmpty() && !config("OTP_FROM").isEmpty(); }

    @GetMapping
    Object options() { return Map.of("google",google(),"mail",mail()); }

    record Flow(String state,String verifier,long until) {}
    record Callback(String code,String state) {}
    private String token() {
        byte[] value=new byte[32];
        random.nextBytes(value);
        return base64(value);
    }
    private String base64(byte[] value) { return Base64.getUrlEncoder().withoutPadding().encodeToString(value); }
    private String form(Map<String,String> fields) {
        return fields.entrySet().stream().map(e->e.getKey()+"="+URLEncoder.encode(e.getValue(),StandardCharsets.UTF_8))
            .collect(Collectors.joining("&"));
    }
    private ResponseStatusException invalid() { return new ResponseStatusException(HttpStatus.BAD_REQUEST); }
    JsonNode exchange(HttpRequest.Builder request) {
        try {
            var response=http.send(request.timeout(Duration.ofSeconds(6)).build(),HttpResponse.BodyHandlers.ofString());
            if (response.statusCode()/100==2) return json.readTree(response.body());
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
        } catch (java.io.IOException | tools.jackson.core.JacksonException ex) {
            // Never log provider payloads or credentials.
        }
        throw new ResponseStatusException(HttpStatus.BAD_GATEWAY);
    }

    @PostMapping(value="/begin",headers="X-Student=guest")
    Object begin(HttpSession session) throws NoSuchAlgorithmException {
        if (!google() || session.getAttribute("learner")!=null) throw invalid();
        var flow=new Flow(token(),token(),System.currentTimeMillis()+600000);
        session.setAttribute("googleFlow",flow);
        var challenge=base64(MessageDigest.getInstance("SHA-256").digest(flow.verifier().getBytes(StandardCharsets.US_ASCII)));
        return Map.of("url","https://accounts.google.com/o/oauth2/v2/auth?"+form(Map.of(
            "client_id",config("GOOGLE_CLIENT_ID"),"redirect_uri",config("GOOGLE_REDIRECT_URI"),
            "response_type","code","scope","openid email","state",flow.state(),
            "code_challenge_method","S256","code_challenge",challenge)));
    }

    @PostMapping(value="/google",headers="X-Student=guest")
    Object login(@RequestBody Callback input,HttpServletRequest request) {
        var session=request.getSession();
        accounts.limit(request.getRemoteAddr());
        if (!google() || session.getAttribute("learner")!=null || input.code()==null ||
            !(session.getAttribute("googleFlow") instanceof Flow flow) ||
            !flow.state().equals(input.state()) || flow.until()<System.currentTimeMillis()) throw invalid();
        session.removeAttribute("googleFlow");
        var tokens=exchange(HttpRequest.newBuilder(URI.create("https://oauth2.googleapis.com/token"))
            .header("Content-Type","application/x-www-form-urlencoded")
            .POST(HttpRequest.BodyPublishers.ofString(form(Map.of(
                "client_id",config("GOOGLE_CLIENT_ID"),"client_secret",config("GOOGLE_CLIENT_SECRET"),
                "code",input.code(),"redirect_uri",config("GOOGLE_REDIRECT_URI"),
                "grant_type","authorization_code","code_verifier",flow.verifier())))));
        var user=exchange(HttpRequest.newBuilder(URI.create("https://openidconnect.googleapis.com/v1/userinfo"))
            .header("Authorization","Bearer "+tokens.path("access_token").asString()));
        if (!user.path("sub").isString() || !user.path("email_verified").asBoolean(false) ||
            !user.path("email").isString()) throw invalid();
        String subject=user.path("sub").asString();
        if (subject.isBlank()) throw invalid();
        var ids=db.query("select id from learners where google_subject=?",(rs,n)->rs.getObject(1,UUID.class),subject);
        UUID id=ids.isEmpty()?UUID.randomUUID():ids.get(0);
        if (ids.isEmpty()) {
            String username="student_"+id.toString().substring(0,8);
            db.update("insert into learners(id,username,password_hash,display_name,google_subject,verified_email) values(?,?,?,?,?,?)",
                id,username,encoder.encode(token()),username,subject,user.path("email").asString());
        }
        return accounts.establish(request,id,db.queryForObject("select session_version from learners where id=?",Integer.class,id));
    }

    record Email(String address,String code) {}
    record Pending(String email,String hash,long sent,int remaining) {}

    @PostMapping("/email/{action}")
    Object email(@PathVariable String action,@RequestHeader("X-Student") UUID student,
                 @RequestBody Email input,HttpSession session,HttpServletRequest request) {
        accounts.require(session,student);
        if (action.equals("status")) return status(student);
        if (!mail()) throw invalid();
        accounts.limit("mail-"+request.getRemoteAddr());
        synchronized(session) {
            long now=System.currentTimeMillis();
            var pending=(Pending)session.getAttribute("emailOtp");
            if (action.equals("send")) {
                String address=input.address();
                if (address==null || address.length()>254 || !address.matches("[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+[.][A-Za-z]{2,}")) throw invalid();
                if (pending!=null && now-pending.sent()<60000) throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS);
                accounts.limit("recipient-"+address.toLowerCase(Locale.ROOT));
                String code=String.valueOf(random.nextInt(100000,1000000));
                sendCode(address,code);
                session.setAttribute("emailOtp",new Pending(address,encoder.encode(code),now,5));
                return Map.of("sent",true);
            }
            if (!action.equals("verify") || pending==null || now-pending.sent()>600000 ||
                pending.remaining()<=0 || input.code()==null || !input.code().matches("[0-9]{6}")) throw invalid();
            session.setAttribute("emailOtp",new Pending(pending.email(),pending.hash(),pending.sent(),pending.remaining()-1));
            if (!encoder.matches(input.code(),pending.hash())) throw invalid();
            session.removeAttribute("emailOtp");
            db.update("update learners set verified_email=? where id=?",pending.email(),student);
            return status(student);
        }
    }

    void sendCode(String address,String code) {
        exchange(HttpRequest.newBuilder(URI.create("https://api.resend.com/emails"))
            .header("Authorization","Bearer "+config("RESEND_API_KEY")).header("Content-Type","application/json")
            .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(Map.of("from",config("OTP_FROM"),
                "to",List.of(address),"subject","CodeKarke email verification",
                "text","Your verification code is "+code+". It expires in 10 minutes. Never share this code.")))));
    }

    private Object status(UUID student) {
        String address=db.queryForObject("select verified_email from learners where id=?",String.class,student);
        return Map.of("email",address==null?"":address);
    }
}
