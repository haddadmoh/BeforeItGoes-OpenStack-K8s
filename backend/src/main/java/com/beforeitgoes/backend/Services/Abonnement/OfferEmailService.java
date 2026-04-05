package com.beforeitgoes.backend.Services.Abonnement;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class OfferEmailService {

    // Injection du JavaMailSender spécifique aux offres
    private final @Qualifier("offerMailSender") JavaMailSender mailSender;

    /**
     * Méthode pour envoyer un email simple à un destinataire
     *
     * @param to      Email du destinataire
     * @param subject Sujet de l'email
     * @param content Contenu texte de l'email
     */
    public void sendOfferEmail(String to, String subject, String content) {
        // Crée le message
        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(to);
        message.setSubject(subject);
        message.setText(content);

        // Envoie le message via le mailSender configuré pour les offres
        mailSender.send(message);
    }
}