package com.beforeitgoes.backend.Repositories;

import com.beforeitgoes.backend.Entities.UserAuthProvider;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserAuthProviderRepository extends JpaRepository<UserAuthProvider, Long> {

    Optional<UserAuthProvider> findByProviderAndProviderUserId(String provider, String providerUserId);

    List<UserAuthProvider> findAllByUserIdOrderByLinkedAtAsc(Long userId);
}
