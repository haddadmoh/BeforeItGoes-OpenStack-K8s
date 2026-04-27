package com.beforeitgoes.backend.Services.Assistant;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.dto.assistant.AssistantSuggestionDto;
import org.springframework.stereotype.Service;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

@Service
public class AssistantRouteKnowledgeService {

    private final List<RouteEntry> routes = List.of(
            route("sign-in", "Sign in", "/sign-in", "Use the sign-in page to access your account.", "La page de connexion permet d'acceder a votre compte.", null, false,
                    keywords("sign in", "signin", "login", "log in", "connexion", "se connecter")),
            route("sign-up", "Sign up", "/sign-up", "Use sign up to create a BeforeItGoes account.", "Utilisez l'inscription pour creer un compte BeforeItGoes.", null, false,
                    keywords("sign up", "signup", "register", "registration", "inscription", "creer un compte")),
            route("forgot-password", "Forgot password", "/forgot-password", "The forgot password page starts the password reset flow.", "La page mot de passe oublie lance la reinitialisation du mot de passe.", null, false,
                    keywords("forgot password", "password reset", "reset password", "mot de passe oublie", "reinitialiser mot de passe")),
            route("home", "Home", "/home", "The home page is the main entry point for the platform.", "La page d'accueil est l'entree principale de la plateforme.", null, false,
                    keywords("home", "accueil")),
            route("about", "About", "/about", "The about page explains the platform and its mission.", "La page a propos explique la plateforme et sa mission.", null, false,
                    keywords("about", "a propos", "apropos")),
            route("contact", "Contact", "/contact", "The contact page is best for reaching the team.", "La page contact est la meilleure option pour joindre l'equipe.", null, false,
                    keywords("contact", "support", "aide", "help")),
            route("shop", "Marketplace", "/shop", "The marketplace page lists vendor offers and storefronts.", "La page marketplace affiche les offres et les boutiques vendeurs.", null, false,
                    keywords("shop", "marketplace", "offers", "offer", "store", "vendor", "boutique", "marche", "offres")),
            route("recycle-partners", "Recycle partners", "/recycle-partners", "Browse recycle partner profiles from this page.", "Consultez les profils des partenaires de recyclage sur cette page.", null, false,
                    keywords("recycle partner", "recycle partners", "partenaire recyclage", "partenaires recyclage")),
            route("profile", "Profile", "/profile", "Your profile page groups account overview, security, and avatar details.", "Votre profil regroupe l'aperçu du compte, la securite et l'avatar.", null, true,
                    keywords("profile", "account", "compte", "profil")),
            route("profile-edit", "Edit profile", "/profile/edit", "Use profile edit to update account information.", "Utilisez la modification du profil pour mettre a jour vos informations.", "OPEN_PROFILE_EDIT", true,
                    keywords("edit profile", "update profile", "modifier profil", "mettre a jour profil")),
            route("profile-security", "Password and security", "/profile/security", "Password changes are handled in the profile security mode.", "Le changement de mot de passe se fait dans la section securite du profil.", "OPEN_RESET_PASSWORD", true,
                    keywords("password", "reset password", "change password", "security", "mot de passe", "securite")),
            route("avatar-setup", "Avatar setup", "/avatar-setup", "Avatar customization lives in the avatar setup flow.", "La personnalisation de l'avatar se fait dans le parcours de configuration avatar.", "OPEN_AVATAR_UPLOAD", true,
                    keywords("avatar", "change avatar", "modifier avatar", "photo profil", "setup avatar")),
            route("subscriptions", "Subscriptions", "/subscriptions", "Browse available subscription plans from this page.", "Consultez les abonnements disponibles depuis cette page.", null, false,
                    keywords("subscription", "subscriptions", "abonnement", "abonnements", "plan")),
            route("my-subscription", "My subscription", "/my-subscription", "Your active subscription details live here.", "Les details de votre abonnement actif se trouvent ici.", null, true,
                    keywords("my subscription", "current subscription", "mon abonnement")),
            route("subscription-history", "Subscription history", "/subscription-history", "Past subscription activity is available in subscription history.", "L'historique des abonnements est disponible ici.", null, true,
                    keywords("subscription history", "historique abonnement", "payment history")),
            route("recyclage-home", "Recycling", "/recyclage", "The recycling area is the main hub for waste workflows.", "L'espace recyclage est le hub principal des workflows de dechets.", null, false,
                    keywords("recycling", "recyclage", "waste", "dechet", "dechets")),
            route("recyclage-available", "Available waste", "/recyclage/available-waste", "Browse available waste lots from this route.", "Consultez les lots de dechets disponibles depuis cette route.", null, false,
                    keywords("available waste", "waste available", "dechets disponibles")),
            route("recyclage-declarer", "Declare waste", "/recyclage/declarer", "Use this page to declare a new waste lot.", "Utilisez cette page pour declarer un nouveau lot de dechets.", null, false,
                    keywords("declare waste", "new waste", "declarer dechet", "ajouter dechet")),
            route("recyclage-mes-dechets", "My waste lots", "/recyclage/mes-dechets", "Your declared waste lots are grouped in this page.", "Vos lots de dechets declares sont regroupes ici.", null, false,
                    keywords("my waste", "mes dechets", "waste lots")),
            route("recyclage-suivi", "Waste tracking", "/recyclage/suivi", "Follow recycling progress and waste processing from the tracking page.", "Suivez l'avancement du recyclage et du traitement depuis la page de suivi.", null, false,
                    keywords("tracking", "suivi", "track waste", "suivre collecte", "progression")),
            route("recyclage-assignes", "Assigned waste", "/recyclage/dechets-assignes", "Assigned waste lots are listed here for the recycling workflow.", "Les dechets assignes sont listes ici pour le workflow recyclage.", null, false,
                    keywords("assigned waste", "dechets assignes", "assignments")),
            route("recyclage-collectes", "Collections", "/recyclage/collectes", "Collection tracking and collection progress are available here.", "Le suivi des collectes et de leur progression est disponible ici.", null, false,
                    keywords("collections", "collectes", "pickup", "collection plan", "livraison")),
            route("recyclage-ai", "AI waste analyzer", "/recyclage/ai-analyzer", "The AI waste analyzer lets you analyze a waste image.", "L'analyseur IA de dechets permet d'analyser une image de dechet.", null, false,
                    keywords("ai analyzer", "waste analyzer", "analyseur", "analyser dechet", "analyser un dechet")),
            route("events", "Events", "/events", "The events page shows current events and participation options.", "La page evenements affiche les evenements et options de participation.", null, false,
                    keywords("events", "event", "evenement", "evenements")),
            route("my-registrations", "My registrations", "/my-registrations", "Your event registrations are listed on this page.", "Vos inscriptions aux evenements sont listees sur cette page.", null, true,
                    keywords("my registrations", "registrations", "mes inscriptions", "participations")),
            route("donations", "Donations", "/donations", "Create and manage food donations from the donations module.", "Creez et gerez les dons alimentaires depuis le module de dons.", null, true,
                    keywords("donation", "donations", "don", "dons", "faire un don")),
            route("reclamations", "Reclamations", "/reclamations", "Create and follow complaints from the reclamations page.", "Creez et suivez les reclamations depuis la page reclamations.", null, true,
                    keywords("reclamation", "reclamations", "complaint", "complaints", "plainte", "creer reclamation")),
            adminRoute("admin-dashboard", "Admin dashboard", "/admin/dashboard", "The admin dashboard is the overview page for the back office.", "Le tableau de bord admin est la page d'ensemble du back office.", null,
                    keywords("admin dashboard", "dashboard", "tableau de bord")),
            adminRoute("admin-users", "User management", "/admin/users", "Manage platform users from the admin users page.", "Gerez les utilisateurs depuis la page admin utilisateurs.", null,
                    keywords("users", "user management", "manage users", "utilisateurs", "gerer utilisateurs")),
            adminRoute("admin-reclamations", "Admin reclamations", "/admin/reclamations", "The admin reclamations page centralizes complaint handling.", "La page admin reclamations centralise le traitement des reclamations.", null,
                    keywords("admin reclamations", "reclamations admin", "complaints admin")),
            adminRoute("admin-donations", "Admin donations", "/admin/donations", "The admin donations page centralizes donation oversight.", "La page admin dons centralise le suivi des dons.", null,
                    keywords("admin donations", "donations admin", "dons admin")),
            adminRoute("admin-associations", "Associations", "/admin/associations", "Association management is available from this admin page.", "La gestion des associations est disponible depuis cette page admin.", null,
                    keywords("associations", "association admin")),
            adminRoute("admin-subscriptions", "Subscription plans", "/admin/subscriptionsPlan", "The admin subscription plan page manages subscription offerings.", "La page admin des plans gere les offres d'abonnement.", null,
                    keywords("subscription plans", "plans abonnement", "admin subscriptions")),
            adminRoute("admin-offers", "Admin offers", "/admin/offers", "Admin offers helps oversee marketplace offers.", "La page admin offres permet de superviser les offres marketplace.", null,
                    keywords("admin offers", "offers admin", "marketplace admin")),
            adminRoute("admin-waste-management", "Waste management", "/admin/recycling/waste-management", "Waste management tools are in this admin recycling page.", "Les outils de gestion des dechets sont dans cette page admin recyclage.", null,
                    keywords("waste management", "gestion dechets")),
            adminRoute("admin-assignments", "Recycling assignments", "/admin/recycling/assignments", "Assignments are managed from this admin recycling route.", "Les assignations sont gerees depuis cette route admin recyclage.", null,
                    keywords("assignments", "assignations recyclage")),
            adminRoute("admin-processing-overview", "Processing overview", "/admin/recycling/processing-overview", "Use processing overview for treatment monitoring.", "Utilisez l'aperçu de traitement pour le suivi des traitements.", null,
                    keywords("processing overview", "treatment overview", "traitement")),
            adminRoute("admin-collections-all", "All collections", "/admin/collections/all", "All collection records are accessible from this admin page.", "Tous les enregistrements de collecte sont accessibles depuis cette page admin.", null,
                    keywords("all collections", "toutes collectes")),
            adminRoute("admin-collections-tracking", "Collection tracking", "/admin/collections/tracking", "Collection tracking is available from this admin route.", "Le suivi des collectes est disponible depuis cette route admin.", null,
                    keywords("collection tracking", "suivi collectes admin")),
            adminRoute("admin-events", "Admin events", "/admin/events", "Manage events from the admin events list.", "Gerez les evenements depuis la liste admin.", null,
                    keywords("admin events", "events admin", "gerer evenements")),
            adminRoute("admin-events-create", "Create event", "/admin/events/create", "Create a new event from the admin event form.", "Creez un nouvel evenement depuis le formulaire admin.", null,
                    keywords("create event", "new event", "creer evenement")),
            adminRoute("admin-events-participations", "Event participations", "/admin/events/participations", "Event participation monitoring is available here.", "Le suivi des participations aux evenements est disponible ici.", null,
                    keywords("participations", "event participations", "participations evenements"))
    );

    public List<RouteEntry> accessibleRoutes(AssistantUserContext context) {
        return routes.stream()
                .filter(route -> route.isAccessibleFor(context))
                .toList();
    }

    public List<AssistantSuggestionDto> topSuggestions(AssistantUserContext context, int limit) {
        return accessibleRoutes(context).stream()
                .sorted(Comparator.comparingInt(RouteEntry::priority).reversed())
                .limit(limit)
                .map(route -> toSuggestion(route, context))
                .toList();
    }

    public List<AssistantSuggestionDto> findMatchingRoutes(String query, AssistantUserContext context, int limit) {
        String normalizedQuery = AssistantTextUtils.normalize(query);
        if (normalizedQuery.isBlank()) {
            return topSuggestions(context, limit);
        }

        Map<RouteEntry, Double> scores = new LinkedHashMap<>();
        for (RouteEntry route : accessibleRoutes(context)) {
            double score = scoreRoute(route, normalizedQuery, context);
            if (score > 0) {
                scores.put(route, score);
            }
        }

        return scores.entrySet().stream()
                .sorted(Map.Entry.<RouteEntry, Double>comparingByValue().reversed())
                .limit(limit)
                .map(entry -> toSuggestion(entry.getKey(), context))
                .toList();
    }

    public RouteEntry routeById(String id) {
        return routes.stream()
                .filter(route -> route.id().equals(id))
                .findFirst()
                .orElse(null);
    }

    public RouteEntry routeByPath(String routePath) {
        if (routePath == null || routePath.isBlank()) {
            return null;
        }

        String comparableRoute = routePath.split("\\?")[0];
        return routes.stream()
                .filter(route -> route.route().equalsIgnoreCase(comparableRoute))
                .findFirst()
                .orElse(null);
    }

    public AssistantSuggestionDto toSuggestion(RouteEntry route, AssistantUserContext context) {
        if (route == null) {
            return null;
        }

        String resolvedRoute = route.route();
        String label = route.label();
        String reason = context.french() ? route.reasonFr() : route.reasonEn();

        if (route.adminOnly() && !context.adminApp()) {
            resolvedRoute = route.route();
        } else if (route.authRequired() && !context.authenticated()) {
            resolvedRoute = "/sign-in?redirectTo=" + URLEncoder.encode(route.route(), StandardCharsets.UTF_8);
            label = context.french()
                    ? "Se connecter pour ouvrir " + route.label()
                    : "Sign in to open " + route.label();
            reason = context.french()
                    ? "Cette page demande une session active avant redirection."
                    : "This page requires an active session before redirecting.";
        }

        return new AssistantSuggestionDto(label, resolvedRoute, route.action(), reason);
    }

    private double scoreRoute(RouteEntry route, String normalizedQuery, AssistantUserContext context) {
        double score = 0;

        if (normalizedQuery.contains(AssistantTextUtils.normalize(route.label()))) {
            score += 4.5;
        }

        for (String keyword : route.keywords()) {
            if (normalizedQuery.contains(keyword)) {
                score += keyword.contains(" ") ? 2.4 : 1.2;
            }
        }

        if (context.currentRoute() != null && !context.currentRoute().isBlank()) {
            String current = context.currentRoute();
            if (Objects.equals(route.route(), current)) {
                score += 1.6;
            } else if (current.startsWith(sectionPrefix(route.route()))) {
                score += 0.7;
            }
        }

        score += route.priority() * 0.01;
        return score;
    }

    private String sectionPrefix(String route) {
        if (route == null || route.isBlank() || !route.startsWith("/")) {
            return "/";
        }

        String[] parts = route.split("/");
        if (parts.length < 2 || parts[1].isBlank()) {
            return "/";
        }

        return "/" + parts[1];
    }

    private static RouteEntry route(
            String id,
            String label,
            String route,
            String reasonEn,
            String reasonFr,
            String action,
            boolean authRequired,
            Set<String> keywords
    ) {
        return new RouteEntry(id, label, route, reasonEn, reasonFr, action, authRequired, false, EnumSet.noneOf(Role.class), keywords, 60);
    }

    private static RouteEntry adminRoute(
            String id,
            String label,
            String route,
            String reasonEn,
            String reasonFr,
            String action,
            Set<String> keywords
    ) {
        return new RouteEntry(id, label, route, reasonEn, reasonFr, action, true, true, EnumSet.of(Role.ADMIN), keywords, 80);
    }

    private static Set<String> keywords(String... values) {
        Set<String> normalized = new java.util.LinkedHashSet<>();
        for (String value : values) {
            String candidate = AssistantTextUtils.normalize(value);
            if (!candidate.isBlank()) {
                normalized.add(candidate);
            }
        }
        return normalized;
    }

    public record AssistantUserContext(
            Role role,
            boolean authenticated,
            boolean french,
            boolean adminApp,
            String currentRoute
    ) {
    }

    public record RouteEntry(
            String id,
            String label,
            String route,
            String reasonEn,
            String reasonFr,
            String action,
            boolean authRequired,
            boolean adminOnly,
            Set<Role> allowedRoles,
            Set<String> keywords,
            int priority
    ) {

        boolean isAccessibleFor(AssistantUserContext context) {
            if (adminOnly) {
                return context.authenticated() && context.role() == Role.ADMIN;
            }

            if (!context.authenticated() && context.role() == null && authRequired) {
                return false;
            }

            if (!allowedRoles.isEmpty() && !allowedRoles.contains(context.role())) {
                return false;
            }

            return true;
        }
    }
}
