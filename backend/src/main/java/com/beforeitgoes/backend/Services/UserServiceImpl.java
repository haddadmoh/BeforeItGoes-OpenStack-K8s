package com.beforeitgoes.backend.Services;

import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Repositories.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class UserServiceImpl implements IUserService {

    private final UserRepository userRepository;
    public UserServiceImpl(UserRepository userRepository) {
        this.userRepository = userRepository;
    }
    @Override
    public User ajouterUtilisateur(User user) {
        return userRepository.save(user);
    }

    @Override
    public List<User> recupererTousLesUtilisateurs() {
        return userRepository.findAll();
    }

    @Override
    public User recupererUtilisateurParId(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Utilisateur introuvable"));
    }

    @Override
    public User modifierUtilisateur(Long id, User user) {

        User utilisateurExistant = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Utilisateur introuvable"));

        utilisateurExistant.setFullName(user.getFullName());
        utilisateurExistant.setEmail(user.getEmail());
        utilisateurExistant.setPassword(user.getPassword());
        utilisateurExistant.setPhone(user.getPhone());
        utilisateurExistant.setAddress(user.getAddress());
        utilisateurExistant.setCity(user.getCity());
        utilisateurExistant.setPostalCode(user.getPostalCode());
        utilisateurExistant.setRole(user.getRole());
        utilisateurExistant.setStatus(user.getStatus());

        return userRepository.save(utilisateurExistant);
    }

    @Override
    public void supprimerUtilisateur(Long id) {
        userRepository.deleteById(id);
    }
}