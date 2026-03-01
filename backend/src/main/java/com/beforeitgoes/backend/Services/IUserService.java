package com.beforeitgoes.backend.Services;

import com.beforeitgoes.backend.Entities.User;
import java.util.List;

public interface IUserService {

    User ajouterUtilisateur(User user);

    List<User> recupererTousLesUtilisateurs();

    User recupererUtilisateurParId(Long id);

    User modifierUtilisateur(Long id, User user);

    void supprimerUtilisateur(Long id);
}