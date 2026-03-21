package com.beforeitgoes.backend.Services.servicesMarketPlace;

public interface SmsService {

    /**
     * Envoie un SMS au numéro donné avec le message fourni.
     *
     * @param toPhoneNumber numéro du destinataire (format E.164 : +21612345678)
     * @param message       texte du SMS
     */
    void sendSms(String toPhoneNumber, String message);

    /**
     * Envoie un message WhatsApp (au client).
     */
    void sendWhatsApp(String toPhoneNumber, String message);
}
