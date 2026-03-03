package com.beforeitgoes.backend.Services;

import com.beforeitgoes.backend.Exceptions.UserNotFoundException;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Repositories.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class UserServiceImpl implements IUserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserServiceImpl(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }
    @Override
    public User ajouterUtilisateur(User user) {
        if (user.getPassword() == null || user.getPassword().isBlank()) {
            throw new IllegalArgumentException("Password is required");
        }

        user.setPassword(passwordEncoder.encode(user.getPassword()));
        return userRepository.save(user);
    }

    @Override
    public List<User> recupererTousLesUtilisateurs() {
        return userRepository.findAll();
    }

    @Override
    public User recupererUtilisateurParId(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException(id));
    }

    @Override
    public User modifierUtilisateur(Long id, User user) {

        User utilisateurExistant = userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException(id));

        utilisateurExistant.setFullName(user.getFullName());
        utilisateurExistant.setEmail(user.getEmail());
        utilisateurExistant.setPhone(user.getPhone());
        utilisateurExistant.setAddress(user.getAddress());
        utilisateurExistant.setCity(user.getCity());
        utilisateurExistant.setPostalCode(user.getPostalCode());
        utilisateurExistant.setRole(user.getRole());
        utilisateurExistant.setStatus(user.getStatus());

        return userRepository.save(utilisateurExistant);
    }

    @Override
    public void updatePassword(Long id, String encodedPassword) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException(id));

        user.setPassword(encodedPassword);
        userRepository.save(user);
    }

    @Override
    public void supprimerUtilisateur(Long id) {
        userRepository.deleteById(id);
    }
}
