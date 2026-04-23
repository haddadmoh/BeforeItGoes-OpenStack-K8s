package com.beforeitgoes.backend.Config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;

import java.util.Properties;

@Configuration
public class MailOfferConfig {

    @Value("${spring.mail.offer.host}")
    private String host;

    @Value("${spring.mail.offer.port}")
    private int port;

    @Value("${spring.mail.offer.username}")
    private String username;

    @Value("${spring.mail.offer.password}")
    private String password;

    @Bean(name = "offerMailSender")
    public JavaMailSender offerMailSender() {

        JavaMailSenderImpl mailSender = new JavaMailSenderImpl();

        mailSender.setHost(host);
        mailSender.setPort(port);
        mailSender.setUsername(username);
        mailSender.setPassword(password);

        Properties props = mailSender.getJavaMailProperties();
        props.put("mail.smtp.auth", "true");
        props.put("mail.smtp.starttls.enable", "true");

        return mailSender;
    }
}