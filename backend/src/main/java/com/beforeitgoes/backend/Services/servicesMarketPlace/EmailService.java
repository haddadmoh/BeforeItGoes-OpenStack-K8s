package com.beforeitgoes.backend.Services.servicesMarketPlace;

public interface EmailService {

    // ✅ Envoyer le reçu PDF par email au client
    void sendPaymentReceiptEmail(String toEmail, String clientName,
                                 String offerTitle, double amount,
                                 byte[] pdfBytes);
}