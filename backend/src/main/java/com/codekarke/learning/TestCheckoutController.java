package com.codekarke.learning;

import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import java.net.URI;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.time.*;
import java.util.*;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.*;

@RestController
@RequestMapping("/api/account/test-checkout")
class TestCheckoutController {
    private final AccountController accounts;
    private final JdbcTemplate db;
    private final ObjectMapper json;
    private final String key,secret;
    private final int amount;
    private final HttpClient client=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build();

    TestCheckoutController(AccountController accounts,JdbcTemplate db,ObjectMapper json,Environment env) {
        this.accounts=accounts;
        this.db=db;
        this.json=json;
        key=env.getProperty("RAZORPAY_TEST_KEY_ID","").strip();
        secret=env.getProperty("RAZORPAY_TEST_KEY_SECRET","").strip();
        int price;
        try { price=Integer.parseInt(env.getProperty("RAZORPAY_TEST_AMOUNT_PAISE","10000")); }
        catch (NumberFormatException invalid) { price=0; }
        amount=price;
    }

    record Payment(String reference,String link,String url,int price,String state,LocalDate verified) {}

    private ResponseStatusException failure() {
        return new ResponseStatusException(HttpStatus.BAD_GATEWAY);
    }

    JsonNode exchange(String path,Map<String,Object> payload) {
        var auth=Base64.getEncoder().encodeToString((key+":"+secret).getBytes(StandardCharsets.UTF_8));
        var builder=HttpRequest.newBuilder(URI.create("https://api.razorpay.com/v1/payment_links"+path))
            .timeout(Duration.ofSeconds(7)).header("Authorization","Basic "+auth);
        if(payload!=null) builder.header("Content-Type","application/json")
            .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(payload)));
        try {
            var response=client.send(builder.build(),HttpResponse.BodyHandlers.ofString());
            if(response.statusCode()/100==2) return json.readTree(response.body());
        } catch(InterruptedException e) {
            Thread.currentThread().interrupt();
        } catch(IOException | tools.jackson.core.JacksonException e) {
            // Never return provider response bodies or credentials.
        }
        throw failure();
    }

    private Payment find(UUID student) {
        return db.query("""
            select reference_id,link_id,checkout_url,amount_paise,state,verified_on
            from sandbox_payments where learner=?
            """,(rs,n)->new Payment(rs.getString(1),rs.getString(2),rs.getString(3),rs.getInt(4),
                rs.getString(5),rs.getObject(6,LocalDate.class)),student).stream().findFirst().orElse(null);
    }

    private void validate(JsonNode result,String ref,int price) {
        if (!ref.equals(result.path("reference_id").asString("")) ||
            !result.path("amount").isIntegralNumber() || result.path("amount").asLong()!=price ||
            !"INR".equals(result.path("currency").asString(""))) throw failure();
    }

    @PostMapping("/{action}")
    Object checkout(@PathVariable String action,@RequestHeader("X-Student") UUID student,HttpSession session) {
        accounts.require(session,student);
        if (!key.matches("rzp_test_[a-zA-Z0-9]+") || secret.isBlank() || amount<100 || amount>1000000) {
            if ("view".equals(action)) return Map.of("enabled",false);
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        if (!"view".equals(action)) {
            accounts.limit("checkout-"+student);
            change(student,action);
        }
        var payment=find(student);
        var result=new HashMap<String,Object>();
        result.put("enabled",true);
        result.put("price",amount);
        result.put("state","ready");
        if(payment!=null && !Set.of("cancelled","expired").contains(payment.state())) {
            result.put("price",payment.price());
            result.put("state",payment.state());
            if(payment.verified()!=null) result.put("verified",payment.verified());
            else result.put("url",payment.url());
        }
        return result;
    }

    private final Set<UUID> busy=java.util.concurrent.ConcurrentHashMap.newKeySet();
    private void change(UUID student,String action) {
        if(!busy.add(student)) throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS);
        try {
            Payment current=find(student);
            if("create".equals(action)) {
                if(current!=null && !Set.of("expired","cancelled").contains(current.state())) return;
                var reference=UUID.randomUUID().toString();
                var data=exchange("",Map.of("amount",amount,"currency","INR","accept_partial",false,
                    "reference_id",reference,"description","CodeKarke premium checkout simulation",
                    "expire_by",Instant.now().plusSeconds(3600).getEpochSecond()));
                validate(data,reference,amount);
                String link=data.path("id").asString("");
                String url=data.path("short_url").asString("");
                if (!link.matches("plink_[A-Za-z0-9]{1,70}") ||
                    !url.matches("https://rzp[.]io/[A-Za-z0-9_/-]{1,450}") ||
                    !"created".equals(data.path("status").asString(""))) throw failure();
                if(current==null) db.update("""
                    insert into sandbox_payments(learner,reference_id,link_id,checkout_url,amount_paise,state)
                    values(?,?,?,?,?,'created')
                    """,student,reference,link,url,amount);
                else db.update("""
                    update sandbox_payments set reference_id=?,link_id=?,checkout_url=?,amount_paise=?,state='created',verified_on=null
                    where learner=? and link_id=? and state in ('expired','cancelled')
                    """,reference,link,url,amount,student,current.link());
            } else if("verify".equals(action) && current!=null) {
                if (!"created".equals(current.state())) return;
                var data=exchange("/"+current.link(),null);
                validate(data,current.reference(),current.price());
                String state=data.path("status").asString("");
                if (!current.link().equals(data.path("id").asString("")) ||
                    !Set.of("created","paid","cancelled","expired").contains(state)) throw failure();
                if("paid".equals(state) && (!data.path("amount_paid").isIntegralNumber() ||
                    data.path("amount_paid").asLong()!=current.price())) throw failure();
                db.update("""
                    update sandbox_payments set state=?,verified_on=? where learner=? and link_id=? and state='created'
                    """,state,"paid".equals(state)?LocalDate.now(ZoneOffset.UTC):null,student,current.link());
            } else throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        } finally { busy.remove(student); }
    }
}
