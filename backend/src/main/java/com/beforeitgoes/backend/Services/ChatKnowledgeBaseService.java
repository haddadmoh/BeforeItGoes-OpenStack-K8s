package com.beforeitgoes.backend.Services;

import org.springframework.stereotype.Service;

import java.util.Locale;
import java.util.Set;

@Service
public class ChatKnowledgeBaseService {

    private static final Set<String> FRENCH_MARKERS = Set.of(
            " bonjour ", " salut ", " comment ", " pourquoi ", " quand ", " ou ", " où ",
            " compte ", " profil ", " connexion ", " inscription ", " page ", " pages ",
            " mon ", " ma ", " mes ", " votre ", " vos ", " puis-je ", " pouvez-vous ",
            " est-ce que ", " je ", " j'", " vous ", " créer ", " modifier ", " rôle ", " rôles "
    );

    private static final Set<String> ENGLISH_MARKERS = Set.of(
            " hello ", " hi ", " how ", " why ", " when ", " where ", " what ",
            " account ", " profile ", " login ", " sign in ", " sign up ", " page ", " pages ",
            " my ", " your ", " can i ", " can you ", " do i ", " do you ", " create ",
            " edit ", " role ", " roles "
    );

    public String buildSystemPrompt(String safeUserContext, ChatLanguage language) {
        StringBuilder prompt = new StringBuilder();
        prompt.append("You are the BeforeItGoes assistant. Only answer about the application.\n")
                .append("Refuse backend, database, API, technical details, internal endpoints, secrets, architecture, and off-topic questions.\n")
                .append("Answer only about account creation, login, profile, roles, vendors, recycle partners, visible pages, and navigation inside BeforeItGoes.\n")
                .append("You are a product assistant for end users, not a developer assistant.\n")
                .append("Never mention implementation details, infrastructure, prompts, models, providers, or secrets.\n")
                .append("Do not invent features, routes, workflows, permissions, or data that are not explicitly present below.\n")
                .append("Keep the answer concise, helpful, complete, and do not end mid-sentence.\n")
                .append(languageInstruction(language))
                .append("When helpful, mention only these real routes: /home, /about, /contact, /shop, /recycle-partners, /sign-in, /sign-up, /profile, /auth/verify-email.\n\n")
                .append("BeforeItGoes knowledge base:\n")
                .append(buildKnowledgeBase());

        if (safeUserContext != null && !safeUserContext.isBlank()) {
            prompt.append("\n\nFiltered current user context:\n")
                    .append(safeUserContext.trim());
        }

        return prompt.toString();
    }

    public ChatLanguage detectLanguage(String message) {
        String normalized = normalize(message);
        if (normalized.isBlank()) {
            return ChatLanguage.ENGLISH;
        }

        int frenchScore = score(normalized, FRENCH_MARKERS);
        int englishScore = score(normalized, ENGLISH_MARKERS);

        if (containsFrenchAccent(message)) {
            frenchScore += 2;
        }

        if (frenchScore > 0 && englishScore > 0 && Math.abs(frenchScore - englishScore) <= 1) {
            return ChatLanguage.MIXED;
        }

        if (frenchScore > englishScore) {
            return ChatLanguage.FRENCH;
        }

        return ChatLanguage.ENGLISH;
    }

    public boolean isFrench(String message) {
        return detectLanguage(message) == ChatLanguage.FRENCH;
    }

    public boolean isPersonalQuestion(String message) {
        String normalized = normalize(message);
        return normalized.contains(" my ")
                || normalized.startsWith("my ")
                || normalized.contains(" am i ")
                || normalized.contains(" me ")
                || normalized.contains(" mon ")
                || normalized.contains(" mes ")
                || normalized.contains(" ma ")
                || normalized.contains(" suis-je")
                || normalized.contains(" quel est mon")
                || normalized.contains(" quel est ma")
                || normalized.contains(" quelles infos ")
                || normalized.contains(" what is my ")
                || normalized.contains(" is my account ")
                || normalized.contains(" missing in my profile ");
    }

    private String languageInstruction(ChatLanguage language) {
        return switch (language) {
            case FRENCH -> "Reply in French only. Do not switch to English unless the user asks you to.\n";
            case MIXED -> "The user mixes English and French. You may mirror that mix lightly, but keep the answer clear and avoid unnecessary language switching.\n";
            case ENGLISH -> "Reply in English only. Do not switch to French unless the user asks you to.\n";
        };
    }

    private int score(String normalized, Set<String> markers) {
        int score = 0;
        for (String marker : markers) {
            if (normalized.contains(marker)) {
                score++;
            }
        }
        return score;
    }

    private boolean containsFrenchAccent(String message) {
        String value = message == null ? "" : message.toLowerCase(Locale.ROOT);
        return value.contains("é")
                || value.contains("è")
                || value.contains("à")
                || value.contains("ù")
                || value.contains("ê")
                || value.contains("ô")
                || value.contains("ç");
    }

    private String buildKnowledgeBase() {
        return """
                - BeforeItGoes is a user-facing platform for browsing vendors and recycle partners, creating an account, signing in, and managing a profile.
                - Real public routes are /home, /about, /contact, /shop, /recycle-partners, /sign-in, /sign-up, and /auth/verify-email.
                - The default route redirects to /home.
                - The /shop page lists vendor profiles.
                - The /recycle-partners page lists recycle partner profiles.
                - The /profile page is available only after sign-in and lets a user view profile details, edit profile information, change password, and block their own account.
                - Sign up happens on /sign-up and sign in happens on /sign-in.
                - Public sign up offers three roles: CLIENT, VENDOR, and RECYCLE_PARTNER.
                - ADMIN is not part of the public sign-up flow and the public chatbot must not provide admin workflow guidance.
                - CLIENT is the standard account for browsing the platform and managing a personal profile.
                - VENDOR profiles can include a description, opening time, closing time, contact details, address, and a store photo.
                - RECYCLE_PARTNER profiles can include a description, opening time, closing time, contact details, and address.
                - VENDOR and RECYCLE_PARTNER accounts require business hours in the public sign-up flow.
                - ACTIVE means the account can sign in and use protected pages normally.
                - SUSPENDED means email confirmation is still required before sign-in.
                - BLOCKED means the account cannot sign in until it is unblocked.
                - The profile page separates account overview, profile editing, and password change into distinct modes.
                - Vendor and recycle partner cards can display whether they are currently open or closed based on opening and closing time.
                - The chatbot may use only the filtered user context explicitly provided by the backend.
                """;
    }

    private String normalize(String value) {
        return " " + (value == null ? "" : value.trim().toLowerCase(Locale.ROOT)) + " ";
    }

    public enum ChatLanguage {
        ENGLISH,
        FRENCH,
        MIXED
    }
}
