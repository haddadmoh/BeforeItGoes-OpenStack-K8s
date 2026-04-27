package com.beforeitgoes.backend.Services.Assistant;

import com.beforeitgoes.backend.Config.AssistantProperties;
import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.dto.assistant.AssistantAutocompleteResponseDto;
import com.beforeitgoes.backend.dto.assistant.AssistantChatResponseDto;
import com.beforeitgoes.backend.dto.assistant.AssistantSuggestionDto;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class AssistantFallbackService {

    private final AssistantProperties assistantProperties;
    private final AssistantRouteKnowledgeService routeKnowledgeService;
    private final List<IntentDefinition> intents = List.of(
            intent("reset-password", "You can change your password from the profile security section.", "Vous pouvez changer votre mot de passe depuis la section securite du profil.",
                    list("profile-security"), list("forgot-password"),
                    keywords("reset password", "change password", "password", "forgot password", "mot de passe", "modifier mot de passe", "reinitialiser mot de passe")),
            intent("change-avatar", "Avatar updates live in the avatar setup flow, with your profile available as a second stop.", "La mise a jour de l'avatar se fait dans le parcours de configuration avatar, avec le profil comme point d'appui.",
                    list("avatar-setup", "profile"), list("avatar-setup"),
                    keywords("avatar", "change avatar", "modifier avatar", "photo profil", "profile picture")),
            intent("update-profile", "Profile details can be updated from the profile edit mode.", "Les informations du profil peuvent etre modifiees depuis le mode edition du profil.",
                    list("profile-edit", "profile"), list("profile-edit"),
                    keywords("update profile", "edit profile", "profile settings", "modifier profil", "mettre a jour profil", "settings")),
            intent("face-auth", "Face ID sign-in starts from the sign-in page, and setup is available from your profile.", "La connexion Face ID commence sur la page de connexion, et la configuration se fait depuis votre profil.",
                    list("profile", "sign-in"), list("sign-in"),
                    keywords("face id", "face authentication", "face auth", "authentification faciale", "reconnaissance faciale")),
            intent("subscriptions", "Subscriptions and plan details are available in the abonnement area.", "Les abonnements et details de plan sont disponibles dans l'espace abonnement.",
                    list("subscriptions", "my-subscription", "subscription-history"), list("subscriptions"),
                    keywords("subscription", "abonnement", "plan", "my subscription", "mon abonnement")),
            intent("recycling", "The recycling hub groups declaration, tracking, collections, and the AI analyzer.", "Le hub recyclage regroupe la declaration, le suivi, les collectes et l'analyseur IA.",
                    list("recyclage-home", "recyclage-collectes", "recyclage-ai"), list("recyclage-home"),
                    keywords("recycling", "recyclage", "waste", "dechet", "dechets")),
            intent("collections", "Collections are tracked from the collectes page, with tracking available alongside it.", "Les collectes se suivent depuis la page collectes, avec le suivi disponible a cote.",
                    list("recyclage-collectes", "recyclage-suivi"), list("recyclage-collectes"),
                    keywords("collections", "collectes", "pickup", "livraison", "voir mes collectes")),
            intent("declare-waste", "New waste declarations are created from the declarer page.", "Les nouvelles declarations de dechets se font depuis la page declarer.",
                    list("recyclage-declarer", "recyclage-home"), list("recyclage-declarer"),
                    keywords("declare waste", "declarer", "new waste", "ajouter dechet")),
            intent("waste-tracking", "Use waste tracking to follow processing progress and lot status.", "Utilisez le suivi des dechets pour suivre l'avancement du traitement et le statut des lots.",
                    list("recyclage-suivi", "recyclage-collectes"), list("recyclage-suivi"),
                    keywords("tracking", "suivi", "track waste", "where is my waste", "suivre dechet")),
            intent("ai-analyzer", "The AI waste analyzer is the best place to analyze a waste image.", "L'analyseur IA de dechets est le meilleur endroit pour analyser une image de dechet.",
                    list("recyclage-ai"), list("recyclage-ai"),
                    keywords("ai analyzer", "waste analyzer", "analyser un dechet", "analyseur ia", "analyser dechet")),
            intent("events", "Events live in the events area, and your own participations are in My registrations.", "Les evenements se trouvent dans l'espace evenements, et vos participations dans Mes inscriptions.",
                    list("events", "my-registrations"), list("events"),
                    keywords("events", "event", "evenement", "evenements", "registrations", "reservations evenement")),
            intent("marketplace", "Marketplace browsing starts from the shop page.", "La navigation marketplace commence depuis la page shop.",
                    list("shop"), list("shop"),
                    keywords("shop", "marketplace", "offer", "offers", "offres", "boutique")),
            intent("reservations", "The current front routes do not expose a dedicated reservations page, so the best starting point is the marketplace page.", "Les routes front actuelles n'exposent pas une page reservee aux reservations, donc le meilleur point de depart est la page marketplace.",
                    list("shop"), list("shop"),
                    keywords("orders", "order", "reservations", "reservation", "mes commandes", "mes reservations", "commande")),
            intent("donations", "The donations module is where you create and follow food donations.", "Le module dons sert a creer et suivre les dons alimentaires.",
                    list("donations"), list("donations"),
                    keywords("donation", "donations", "faire un don", "don", "dons")),
            intent("reclamations", "The reclamations page is the right place to create or follow a complaint.", "La page reclamations est le bon endroit pour creer ou suivre une reclamation.",
                    list("reclamations"), list("reclamations"),
                    keywords("reclamation", "reclamations", "complaint", "plainte", "creer une reclamation")),
            intent("admin-users", "User management is available from the admin users page.", "La gestion des utilisateurs est disponible depuis la page admin utilisateurs.",
                    list("admin-users", "admin-dashboard"), List.of(),
                    keywords("manage users", "users", "utilisateurs", "gerer utilisateurs")),
            intent("admin-dashboard", "The admin dashboard is the best overview for back-office activity.", "Le tableau de bord admin est la meilleure vue d'ensemble du back-office.",
                    list("admin-dashboard"), List.of(),
                    keywords("admin dashboard", "dashboard", "tableau de bord admin")),
            intent("admin-donations", "Admin donation oversight is handled from the admin donations page.", "Le suivi admin des dons se fait depuis la page admin dons.",
                    list("admin-donations"), List.of(),
                    keywords("admin donations", "dons admin")),
            intent("admin-reclamations", "Admin complaint handling is grouped in the admin reclamations area.", "Le traitement admin des reclamations est groupe dans l'espace admin reclamations.",
                    list("admin-reclamations"), List.of(),
                    keywords("admin reclamations", "reclamations admin", "plaintes admin"))
    );

    public AssistantFallbackService(
            AssistantProperties assistantProperties,
            AssistantRouteKnowledgeService routeKnowledgeService
    ) {
        this.assistantProperties = assistantProperties;
        this.routeKnowledgeService = routeKnowledgeService;
    }

    public AssistantChatResponseDto answer(String message, AssistantRouteKnowledgeService.AssistantUserContext context) {
        String normalizedMessage = AssistantTextUtils.normalize(message);
        IntentMatch bestMatch = intents.stream()
                .map(intent -> new IntentMatch(intent, scoreIntent(intent, normalizedMessage, context)))
                .filter(match -> match.score() > 0)
                .max(Comparator.comparingDouble(IntentMatch::score))
                .orElse(null);

        if (bestMatch == null) {
            List<AssistantSuggestionDto> suggestions = routeKnowledgeService.findMatchingRoutes(message, context, assistantProperties.getMaxSuggestions());
            if (suggestions.isEmpty()) {
                suggestions = routeKnowledgeService.topSuggestions(context, Math.min(assistantProperties.getMaxSuggestions(), 4));
            }

            String reply = context.french()
                    ? "Je peux vous guider vers les bonnes pages BeforeItGoes. Voici les routes les plus utiles selon votre demande."
                    : "I can guide you to the right BeforeItGoes pages. These are the most useful routes for your request.";

            return new AssistantChatResponseDto(reply, suggestions, 0.44, "fallback");
        }

        List<String> routeIds = context.authenticated() ? bestMatch.intent().routeIds() : bestMatch.intent().guestRouteIds();
        if (routeIds.isEmpty()) {
            routeIds = bestMatch.intent().routeIds();
        }

        List<AssistantSuggestionDto> suggestions = mapRoutes(routeIds, context);
        if (suggestions.isEmpty()) {
            suggestions = routeKnowledgeService.findMatchingRoutes(message, context, assistantProperties.getMaxSuggestions());
        }

        String reply = context.french() ? bestMatch.intent().replyFr() : bestMatch.intent().replyEn();
        double confidence = Math.min(0.96, 0.56 + (bestMatch.score() * 0.08));
        return new AssistantChatResponseDto(reply, suggestions, confidence, "rules");
    }

    public AssistantAutocompleteResponseDto autocomplete(String query, String contextHint, AssistantRouteKnowledgeService.AssistantUserContext context, int limit) {
        String normalizedQuery = AssistantTextUtils.normalize(query);
        if (normalizedQuery.length() < 2) {
            return new AssistantAutocompleteResponseDto(List.of());
        }

        Set<String> suggestions = new LinkedHashSet<>();

        intents.stream()
                .filter(intent -> matchesAutocompleteIntent(intent, normalizedQuery))
                .flatMap(intent -> intent.samplePrompts().stream())
                .filter(prompt -> AssistantTextUtils.normalize(prompt).contains(normalizedQuery))
                .limit(limit)
                .forEach(suggestions::add);

        if ("profile".equalsIgnoreCase(contextHint)) {
            addIfMatching(suggestions, normalizedQuery, limit,
                    "update profile", "change avatar", "reset password", "set up Face ID");
        }

        if ("contact".equalsIgnoreCase(contextHint)) {
            addIfMatching(suggestions, normalizedQuery, limit,
                    "contact support", "ask for help", "report an issue");
        }

        routeKnowledgeService.findMatchingRoutes(query, context, limit).stream()
                .map(AssistantSuggestionDto::label)
                .forEach(label -> addSuggestion(suggestions, label, limit));

        return new AssistantAutocompleteResponseDto(new ArrayList<>(suggestions).stream().limit(limit).toList());
    }

    public List<AssistantSuggestionDto> routeSuggestions(String message, AssistantRouteKnowledgeService.AssistantUserContext context, int limit) {
        List<AssistantSuggestionDto> suggestions;
        if (message == null || message.isBlank()) {
            suggestions = routeKnowledgeService.topSuggestions(context, limit);
        } else {
            suggestions = answer(message, context).suggestions();
        }

        return suggestions.stream().limit(limit).toList();
    }

    private List<AssistantSuggestionDto> mapRoutes(List<String> routeIds, AssistantRouteKnowledgeService.AssistantUserContext context) {
        List<AssistantSuggestionDto> suggestions = new ArrayList<>();
        for (String routeId : routeIds) {
            AssistantRouteKnowledgeService.RouteEntry route = routeKnowledgeService.routeById(routeId);
            if (route == null || !route.isAccessibleFor(context)) {
                continue;
            }

            AssistantSuggestionDto suggestion = routeKnowledgeService.toSuggestion(route, context);
            if (suggestion != null) {
                suggestions.add(suggestion);
            }
        }
        return suggestions;
    }

    private double scoreIntent(IntentDefinition intent, String normalizedMessage, AssistantRouteKnowledgeService.AssistantUserContext context) {
        if (normalizedMessage.isBlank()) {
            return 0;
        }

        double score = 0;
        for (String keyword : intent.keywords()) {
            if (normalizedMessage.contains(keyword)) {
                score += keyword.contains(" ") ? 2.6 : 1.1;
            }
        }

        if (!intent.routeIds().isEmpty()) {
            for (String routeId : intent.routeIds()) {
                AssistantRouteKnowledgeService.RouteEntry route = routeKnowledgeService.routeById(routeId);
                if (route != null && route.isAccessibleFor(context) && normalizedMessage.contains(AssistantTextUtils.normalize(route.label()))) {
                    score += 1.8;
                }
            }
        }

        if (context.role() == Role.ADMIN && intent.routeIds().stream().anyMatch(routeId -> routeId.startsWith("admin-"))) {
            score += 0.7;
        }

        if (context.currentRoute() != null && !context.currentRoute().isBlank()) {
            for (String routeId : intent.routeIds()) {
                AssistantRouteKnowledgeService.RouteEntry route = routeKnowledgeService.routeById(routeId);
                if (route != null && context.currentRoute().startsWith(route.route().split("\\?")[0])) {
                    score += 0.4;
                }
            }
        }

        return score;
    }

    private void addIfMatching(Set<String> suggestions, String normalizedQuery, int limit, String... values) {
        for (String value : values) {
            if (suggestions.size() >= limit) {
                return;
            }

            if (AssistantTextUtils.normalize(value).contains(normalizedQuery)) {
                suggestions.add(value);
            }
        }
    }

    private void addSuggestion(Set<String> suggestions, String value, int limit) {
        if (suggestions.size() < limit) {
            suggestions.add(value);
        }
    }

    private boolean matchesAutocompleteIntent(IntentDefinition intent, String normalizedQuery) {
        if (normalizedQuery.isBlank()) {
            return false;
        }

        if (intent.samplePrompts().stream().map(AssistantTextUtils::normalize).anyMatch(prompt -> prompt.contains(normalizedQuery))) {
            return true;
        }

        return intent.keywords().stream().anyMatch(keyword -> keyword.contains(normalizedQuery) || normalizedQuery.contains(keyword));
    }

    private static IntentDefinition intent(
            String id,
            String replyEn,
            String replyFr,
            List<String> routeIds,
            List<String> guestRouteIds,
            Set<String> keywords
    ) {
        List<String> prompts = keywords.stream()
                .map(keyword -> keyword.replace("  ", " ").trim())
                .filter(keyword -> keyword.length() >= 3)
                .limit(6)
                .map(keyword -> keyword.substring(0, 1).toUpperCase(Locale.ROOT) + keyword.substring(1))
                .toList();

        return new IntentDefinition(id, replyEn, replyFr, routeIds, guestRouteIds, keywords, prompts);
    }

    private static Set<String> keywords(String... values) {
        Set<String> normalized = new LinkedHashSet<>();
        for (String value : values) {
            String candidate = AssistantTextUtils.normalize(value);
            if (!candidate.isBlank()) {
                normalized.add(candidate);
            }
        }
        return normalized;
    }

    private static List<String> list(String... values) {
        return List.of(values);
    }

    private record IntentMatch(IntentDefinition intent, double score) {
    }

    private record IntentDefinition(
            String id,
            String replyEn,
            String replyFr,
            List<String> routeIds,
            List<String> guestRouteIds,
            Set<String> keywords,
            List<String> samplePrompts
    ) {
    }
}
