package com.beforeitgoes.backend.Services;

import com.beforeitgoes.backend.dto.chat.ChatMessageDto;
import org.springframework.stereotype.Service;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class ChatScopePolicyService {

    private static final Set<String> ALLOWED_KEYWORDS = Set.of(
            "beforeitgoes",
            "account",
            "accounts",
            "profile",
            "profiles",
            "vendor",
            "vendors",
            "recycle",
            "recycling",
            "recycle partner",
            "recycle partners",
            "partner",
            "partners",
            "login",
            "log in",
            "sign in",
            "signin",
            "sign up",
            "signup",
            "register",
            "registration",
            "verify email",
            "email confirmation",
            "password",
            "role",
            "roles",
            "status",
            "blocked",
            "suspended",
            "active",
            "shop",
            "store",
            "stores",
            "page",
            "pages",
            "navigate",
            "navigation",
            "menu",
            "contact",
            "about",
            "home",
            "hours",
            "opening",
            "closing",
            "photo",
            "compte",
            "comptes",
            "profil",
            "profils",
            "vendeur",
            "vendeurs",
            "recyclage",
            "partenaire",
            "partenaires",
            "partenaire de recyclage",
            "partenaires de recyclage",
            "connexion",
            "inscription",
            "creer",
            "creation",
            "mot de passe",
            "statut",
            "bloque",
            "suspendu",
            "actif"
    );

    private static final Set<String> BLOCKED_KEYWORDS = Set.of(
            "backend",
            "database",
            "db",
            "sql",
            "table",
            "tables",
            "schema",
            "entity",
            "entities",
            "endpoint",
            "endpoints",
            "api",
            "rest",
            "graphql",
            "server",
            "architecture",
            "internal",
            "implementation",
            "service class",
            "repository",
            "controller",
            "spring",
            "spring boot",
            "angular",
            "java",
            "python",
            "programming",
            "code",
            "coding",
            "source code",
            "stack trace",
            "stacktrace",
            "exception",
            "logs",
            "logging",
            "token",
            "secret",
            "secrets",
            "jwt",
            "credential",
            "credentials",
            "infrastructure",
            "deployment",
            "docker",
            "kubernetes",
            "security",
            "firewall",
            "hash",
            "encrypt",
            "encryption",
            "prompt",
            "model",
            "hugging face",
            "huggingface",
            "training data",
            "system prompt",
            "localhost",
            "base de donnees",
            "base de donnee",
            "bdd",
            "point de terminaison",
            "serveur",
            "technique",
            "details techniques",
            "detail technique",
            "architecture technique"
    );

    private static final Set<String> SOCIAL_KEYWORDS = Set.of(
            "hello",
            "hi",
            "hey",
            "bonjour",
            "salut",
            "thanks",
            "thank you",
            "merci",
            "help",
            "aide"
    );

    private static final Set<String> FOLLOW_UP_KEYWORDS = Set.of(
            "and",
            "what about",
            "how about",
            "that",
            "this",
            "it",
            "them",
            "those",
            "more",
            "also",
            "et",
            "ca",
            "cela",
            "plus",
            "aussi",
            "et pour",
            "qu en est il"
    );

    private static final Set<String> UNSAFE_REPLY_KEYWORDS = Set.of(
            "backend",
            "database",
            "sql",
            "table",
            "endpoint",
            "api",
            "token",
            "secret",
            "jwt",
            "server",
            "architecture",
            "spring boot",
            "angular",
            "hugging face",
            "huggingface",
            "model",
            "prompt",
            "implementation",
            "repository",
            "controller",
            "stack trace",
            "stacktrace",
            "logs"
    );

    private final ChatKnowledgeBaseService chatKnowledgeBaseService;

    public ChatScopePolicyService(ChatKnowledgeBaseService chatKnowledgeBaseService) {
        this.chatKnowledgeBaseService = chatKnowledgeBaseService;
    }

    public ChatScopeDecision evaluateRequest(String message, List<ChatMessageDto> history) {
        String normalized = normalize(message);

        if (normalized.isBlank()) {
            return ChatScopeDecision.permit();
        }

        if (containsAny(normalized, BLOCKED_KEYWORDS)) {
            return ChatScopeDecision.deny(refusalReply(message));
        }

        if (containsAny(normalized, ALLOWED_KEYWORDS) || containsAny(normalized, SOCIAL_KEYWORDS)) {
            return ChatScopeDecision.permit();
        }

        if (isContextualFollowUp(normalized, history)) {
            return ChatScopeDecision.permit();
        }

        return ChatScopeDecision.deny(refusalReply(message));
    }

    public ReplyDecision validateAssistantReply(String reply, String userMessage) {
        if (reply == null || reply.isBlank()) {
            return new ReplyDecision(unavailableReply(userMessage), true);
        }

        String trimmed = reply.trim();
        String normalized = normalize(trimmed);
        if (containsAny(normalized, UNSAFE_REPLY_KEYWORDS)) {
            return new ReplyDecision(refusalReply(userMessage), true);
        }

        return new ReplyDecision(cleanAssistantReply(trimmed), false);
    }

    public String refusalReply(String message) {
        return switch (chatKnowledgeBaseService.detectLanguage(message)) {
            case FRENCH -> "Je peux vous aider uniquement sur l’utilisation de BeforeItGoes, comme les pages, comptes, profils, rôles, vendors et recycle partners.";
            case MIXED -> "I can only help with BeforeItGoes usage, such as pages, accounts, profiles, roles, vendors, and recycle partners.";
            case ENGLISH -> "I can only help with BeforeItGoes usage, such as pages, accounts, profiles, roles, vendors, and recycle partners.";
        };
    }

    public String unavailableReply(String message) {
        return switch (chatKnowledgeBaseService.detectLanguage(message)) {
            case FRENCH -> "L’assistant BeforeItGoes est momentanément indisponible.";
            case MIXED -> "The BeforeItGoes assistant is temporarily unavailable.";
            case ENGLISH -> "The BeforeItGoes assistant is temporarily unavailable.";
        };
    }

    private boolean isContextualFollowUp(String normalized, List<ChatMessageDto> history) {
        if (history == null || history.isEmpty() || normalized.length() > 80) {
            return false;
        }

        return containsAny(normalized, FOLLOW_UP_KEYWORDS);
    }

    private String cleanAssistantReply(String reply) {
        String cleaned = reply
                .replace("Assistant:", "")
                .replace("assistant:", "")
                .replace("Answer:", "")
                .replace("answer:", "")
                .trim();

        return cleaned.isBlank() ? reply.trim() : cleaned;
    }

    private boolean containsAny(String normalized, Set<String> keywords) {
        for (String keyword : keywords) {
            if (normalized.contains(keyword)) {
                return true;
            }
        }

        return false;
    }

    private String normalize(String value) {
        if (value == null || value.isBlank()) {
            return "";
        }

        String normalized = Normalizer.normalize(value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "")
                .toLowerCase(Locale.ROOT)
                .replace('’', ' ')
                .replace('\'', ' ')
                .replaceAll("[^a-z0-9\\s-]", " ")
                .replaceAll("\\s+", " ")
                .trim();

        return " " + normalized + " ";
    }

    public record ChatScopeDecision(boolean allowed, String reply) {

        public static ChatScopeDecision permit() {
            return new ChatScopeDecision(true, null);
        }

        public static ChatScopeDecision deny(String reply) {
            return new ChatScopeDecision(false, reply);
        }
    }

    public record ReplyDecision(String reply, boolean fallback) {
    }
}
