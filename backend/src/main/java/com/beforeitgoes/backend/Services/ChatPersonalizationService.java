package com.beforeitgoes.backend.Services;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.Status;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.security.CustomUserDetails;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

@Service
public class ChatPersonalizationService {

    private final UserAccountService userAccountService;
    private final ChatKnowledgeBaseService chatKnowledgeBaseService;

    public ChatPersonalizationService(
            UserAccountService userAccountService,
            ChatKnowledgeBaseService chatKnowledgeBaseService
    ) {
        this.userAccountService = userAccountService;
        this.chatKnowledgeBaseService = chatKnowledgeBaseService;
    }

    public Optional<String> tryAnswerDirect(String message, CustomUserDetails currentUser) {
        String normalized = normalize(message);
        ChatKnowledgeBaseService.ChatLanguage language = chatKnowledgeBaseService.detectLanguage(message);
        boolean french = language == ChatKnowledgeBaseService.ChatLanguage.FRENCH;

        if (!chatKnowledgeBaseService.isPersonalQuestion(message)) {
            return Optional.empty();
        }

        if (currentUser == null) {
            return Optional.of(switch (language) {
                case FRENCH -> "Je peux répondre aux questions sur votre compte après connexion. Connectez-vous puis reposez votre question.";
                case MIXED -> "I can answer account-specific questions after you sign in. Je peux répondre aux questions sur votre compte après connexion.";
                case ENGLISH -> "I can answer account-specific questions after you sign in. Please sign in and ask again.";
            });
        }

        User user = userAccountService.getRequiredByEmail(currentUser.getUsername());

        if (containsAny(normalized, "what is my role", "my role", "quel est mon role", "quel est ma role", "suis-je")) {
            return Optional.of(roleReply(user, french));
        }

        if (containsAny(normalized, "is my account active", "my account status", "mon compte est-il actif", "mon compte est il actif", "mon statut")) {
            return Optional.of(statusReply(user, french));
        }

        if (containsAny(normalized, "why is my account blocked", "why is my account suspended", "pourquoi mon compte est bloque", "pourquoi mon compte est suspendu")) {
            return Optional.of(blockReasonReply(user, french));
        }

        if (containsAny(normalized, "what information is missing", "missing in my profile", "what is missing in my profile", "quelles infos manquent", "quelles informations manquent")) {
            return Optional.of(missingProfileReply(user, french));
        }

        return Optional.empty();
    }

    public String buildSafeUserContext(CustomUserDetails currentUser) {
        if (currentUser == null) {
            return "";
        }

        User user = userAccountService.getRequiredByEmail(currentUser.getUsername());
        List<String> missingFields = computeMissingProfileFields(user);

        return """
                - Current user display name: %s
                - Current user role: %s
                - Current user account status: %s
                - Missing profile fields: %s
                """.formatted(
                safe(user.getFullName()),
                user.getRole().name(),
                user.getStatus().name(),
                missingFields.isEmpty() ? "none" : String.join(", ", missingFields)
        );
    }

    private String roleReply(User user, boolean french) {
        return switch (user.getRole()) {
            case CLIENT -> french
                    ? "Votre role est CLIENT. C'est le compte standard pour naviguer sur BeforeItGoes et gerer votre profil."
                    : "Your role is CLIENT. This is the standard account for browsing BeforeItGoes and managing your profile.";
            case VENDOR -> french
                    ? "Votre role est VENDOR. Votre profil est presente comme un store public dans la page /shop."
                    : "Your role is VENDOR. Your profile is presented as a public store in the /shop page.";
            case RECYCLE_PARTNER -> french
                    ? "Votre role est RECYCLE_PARTNER. Votre profil apparait dans la page publique /recycle-partners."
                    : "Your role is RECYCLE_PARTNER. Your profile appears in the public /recycle-partners page.";
            case ADMIN -> french
                    ? "Votre role est ADMIN. Le chatbot public ne fournit pas de logique d'administration."
                    : "Your role is ADMIN. The public chatbot does not provide admin workflow logic.";
        };
    }

    private String statusReply(User user, boolean french) {
        return switch (user.getStatus()) {
            case ACTIVE -> french
                    ? "Votre compte est ACTIVE. Vous pouvez utiliser les espaces proteges normalement."
                    : "Your account is ACTIVE. You can use the protected areas normally.";
            case SUSPENDED -> french
                    ? "Votre compte est SUSPENDED. Cela signifie qu'une confirmation email est encore requise avant connexion."
                    : "Your account is SUSPENDED. That means email confirmation is still required before sign-in.";
            case BLOCKED -> french
                    ? "Votre compte est BLOCKED. Il ne peut pas se connecter tant qu'il n'est pas debloque."
                    : "Your account is BLOCKED. It cannot sign in until it is unblocked.";
        };
    }

    private String blockReasonReply(User user, boolean french) {
        if (user.getStatus() == Status.BLOCKED) {
            return french
                    ? "Votre compte est actuellement bloque. Sur BeforeItGoes, un compte bloque ne peut pas se connecter tant qu'il n'est pas debloque."
                    : "Your account is currently blocked. On BeforeItGoes, a blocked account cannot sign in until it is unblocked.";
        }

        if (user.getStatus() == Status.SUSPENDED) {
            return french
                    ? "Votre compte n'est pas bloque, il est en attente de confirmation email."
                    : "Your account is not blocked; it is waiting for email confirmation.";
        }

        return french
                ? "Votre compte n'est pas bloque actuellement."
                : "Your account is not currently blocked.";
    }

    private String missingProfileReply(User user, boolean french) {
        List<String> missingFields = computeMissingProfileFields(user);
        if (missingFields.isEmpty()) {
            return french
                    ? "Votre profil semble complet pour votre role."
                    : "Your profile looks complete for your role.";
        }

        return french
                ? "Les informations de profil encore manquantes sont : " + String.join(", ", missingFields) + "."
                : "The profile information still missing is: " + String.join(", ", missingFields) + ".";
    }

    private List<String> computeMissingProfileFields(User user) {
        List<String> missingFields = new ArrayList<>();

        addIfBlank(missingFields, "phone", user.getPhone());
        addIfBlank(missingFields, "address", user.getAddress());
        addIfBlank(missingFields, "city", user.getCity());
        addIfBlank(missingFields, "postal code", user.getPostalCode());

        if (user.getRole() == Role.VENDOR || user.getRole() == Role.RECYCLE_PARTNER) {
            if (user.getOpeningTime() == null) {
                missingFields.add("opening time");
            }
            if (user.getClosingTime() == null) {
                missingFields.add("closing time");
            }
            addIfBlank(missingFields, "description", user.getDescription());
        }

        if (user.getRole() == Role.VENDOR) {
            addIfBlank(missingFields, "store photo", user.getPhotoUrl());
        }

        return missingFields;
    }

    private void addIfBlank(List<String> missingFields, String label, String value) {
        if (value == null || value.trim().isEmpty()) {
            missingFields.add(label);
        }
    }

    private boolean containsAny(String normalized, String... values) {
        for (String value : values) {
            if (normalized.contains(value)) {
                return true;
            }
        }
        return false;
    }

    private String safe(String value) {
        return value == null || value.isBlank() ? "Unknown" : value.trim();
    }

    private String normalize(String value) {
        return value == null ? "" : value.trim().toLowerCase(Locale.ROOT);
    }
}
