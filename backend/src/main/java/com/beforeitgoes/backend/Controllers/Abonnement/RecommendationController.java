package com.beforeitgoes.backend.Controllers.Abonnement;

import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.Services.Abonnement.RecommendationService;
import com.beforeitgoes.backend.dto.recommendation.RecommendationResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/recommendation")
@RequiredArgsConstructor
public class RecommendationController {

    private final RecommendationService recommendationService;
    private final UserRepository userRepository;

    @GetMapping("/my-plan")
    public RecommendationResponse getMyPlanRecommendation() {
        User currentUser = getCurrentUser();
        return recommendationService.getRecommendationForUser(currentUser);
    }

    private User getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String email = auth.getName();
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));
    }
}