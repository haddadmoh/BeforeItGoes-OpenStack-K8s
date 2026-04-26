package com.beforeitgoes.backend.Services.servicesMarketPlace.impl;


import com.beforeitgoes.backend.Config.Twilio.TwilioConfig;
import com.beforeitgoes.backend.Services.servicesMarketPlace.SmsService;
import com.twilio.Twilio;
import com.twilio.rest.api.v2010.account.Message;
import com.twilio.type.PhoneNumber;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class TwilioSmsServiceImpl implements SmsService {

    private final TwilioConfig twilioConfig;

    // ── Numéro Sandbox WhatsApp Twilio ───────────────────
    private static final String WHATSAPP_SANDBOX = "whatsapp:+14155238886";

    // ── Initialiser Twilio au démarrage ──────────────────
    @PostConstruct
    public void initTwilio() {
        Twilio.init(twilioConfig.getAccountSid(), twilioConfig.getAuthToken());
        log.info("✅ Twilio initialized successfully.");
    }

    // ── ✅ SMS classique — VENDOR ─────────────────────────
    @Async
    @Override
    public void sendSms(String toPhoneNumber, String message) {
        try {
            log.info("📱 Sending SMS to {}…", toPhoneNumber);

            Message smsMessage = Message.creator(
                    new PhoneNumber(toPhoneNumber),
                    new PhoneNumber(twilioConfig.getPhoneNumber()),
                    message
            ).create();

            log.info("✅ SMS sent. SID: {}", smsMessage.getSid());

        } catch (Exception e) {
            log.error("❌ Failed to send SMS to {}: {}", toPhoneNumber, e.getMessage());
        }
    }

    // ── ✅ WhatsApp — CLIENT ──────────────────────────────
    @Async
    @Override
    public void sendWhatsApp(String toPhoneNumber, String message) {
        try {
            log.info("💬 Sending WhatsApp to {}…", toPhoneNumber);

            // ✅ Format WhatsApp : "whatsapp:+216XXXXXXXX"
            String whatsappTo = "whatsapp:" + toPhoneNumber;

            Message whatsappMessage = Message.creator(
                    new PhoneNumber(whatsappTo),    // destinataire
                    new PhoneNumber(WHATSAPP_SANDBOX), // sandbox Twilio
                    message
            ).create();

            log.info("✅ WhatsApp sent. SID: {}", whatsappMessage.getSid());

        } catch (Exception e) {
            log.error("❌ Failed to send WhatsApp to {}: {}", toPhoneNumber, e.getMessage());
        }
    }
}
