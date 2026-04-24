package com.beforeitgoes.backend.Repositories;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.Status;
import com.beforeitgoes.backend.Entities.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
@Repository
public interface UserRepository extends JpaRepository<User, Long>, JpaSpecificationExecutor<User> {

    Optional<User> findByEmailIgnoreCase(String email);


    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);

    boolean existsByPhoneAndIdNot(String phone, Long id);

    boolean existsByPhone(String phone);

    List<User> findAllByRoleAndStatusOrderByUpdatedAtDescFullNameAsc(Role role, Status status);
}
