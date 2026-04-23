package com.beforeitgoes.backend.Config;

import com.twilio.Twilio;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;

import jakarta.annotation.PostConstruct;
@Configuration
public class TwilioConfig {

    @Value("${twilio.accountSid}")
    private String accountSid;

    @Value("${twilio.authToken}")
    private String authToken;

    public String getAccountSid() {
        return accountSid;
    }

    public void setAccountSid(String accountSid) {
        this.accountSid = accountSid;
    }

    public String getAuthToken() {
        return authToken;
    }

    public void setAuthToken(String authToken) {
        this.authToken = authToken;
    }

    public void setFromPhoneNumber(String fromPhoneNumber) {
        this.fromPhoneNumber = fromPhoneNumber;
    }

    @Value("${twilio.phoneNumber}")
    private String fromPhoneNumber;

    public String getFromPhoneNumber() {
        return fromPhoneNumber;
    }

    @PostConstruct
    public void init() {
        Twilio.init(accountSid, authToken);
        System.out.println("✔ Twilio initialisé avec succès !");
        System.out.println("Twilio from: " + getFromPhoneNumber());
        System.out.println("Twilio SID loaded: " + (accountSid != null && !accountSid.isBlank()));
        System.out.println("Twilio token loaded: " + (authToken != null && !authToken.isBlank()));
    }
}