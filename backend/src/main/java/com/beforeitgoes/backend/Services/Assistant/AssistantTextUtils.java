package com.beforeitgoes.backend.Services.Assistant;

import java.text.Normalizer;
import java.util.Locale;

final class AssistantTextUtils {

    private AssistantTextUtils() {
    }

    static String normalize(String value) {
        if (value == null || value.isBlank()) {
            return "";
        }

        return Normalizer.normalize(value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "")
                .toLowerCase(Locale.ROOT)
                .replace('\'', ' ')
                .replaceAll("[^a-z0-9\\s/-]", " ")
                .replaceAll("\\s+", " ")
                .trim();
    }

    static boolean containsAny(String normalizedText, String... candidates) {
        if (normalizedText == null || normalizedText.isBlank()) {
            return false;
        }

        for (String candidate : candidates) {
            String normalizedCandidate = normalize(candidate);
            if (!normalizedCandidate.isBlank() && normalizedText.contains(normalizedCandidate)) {
                return true;
            }
        }

        return false;
    }

    static boolean isFrench(String locale, String message) {
        String normalizedLocale = normalize(locale);
        if (normalizedLocale.startsWith("fr")) {
            return true;
        }

        String normalizedMessage = normalize(message);
        return containsAny(
                normalizedMessage,
                "bonjour",
                "salut",
                "mot de passe",
                "profil",
                "compte",
                "don",
                "reclamation",
                "collecte",
                "dechet",
                "abonnement",
                "commande",
                "reservation",
                "avatar",
                "modifier",
                "creer",
                "gerer",
                "utilisateurs"
        );
    }
}
