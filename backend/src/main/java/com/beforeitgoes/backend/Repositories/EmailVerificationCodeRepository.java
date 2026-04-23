package com.beforeitgoes.backend.Repositories;

import com.beforeitgoes.backend.Entities.EmailVerificationCode;
import com.beforeitgoes.backend.Entities.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface EmailVerificationCodeRepository extends JpaRepository<EmailVerificationCode, Long> {

    Optional<EmailVerificationCode> findByUser(User user);

    void deleteByUser(User user);
}
