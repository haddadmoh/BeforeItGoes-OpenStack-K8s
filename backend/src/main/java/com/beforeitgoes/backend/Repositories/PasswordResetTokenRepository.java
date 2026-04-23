package com.beforeitgoes.backend.Repositories;

import com.beforeitgoes.backend.Entities.PasswordResetToken;
import com.beforeitgoes.backend.Entities.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, Long> {

    Optional<PasswordResetToken> findByToken(String token);

    void deleteByUser(User user);
}
