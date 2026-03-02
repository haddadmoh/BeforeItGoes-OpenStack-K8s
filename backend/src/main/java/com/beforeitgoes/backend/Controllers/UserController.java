package com.beforeitgoes.backend.Controllers;

import lombok.AllArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Services.IUserService;

import java.util.List;

@RestController
@AllArgsConstructor
@RequestMapping("/user")
@CrossOrigin(origins = "http://localhost:4200")
public class UserController {

    @Autowired
    private IUserService userService;

    @PostMapping("/addUser")
    public User addUser(@RequestBody User user) {
        return userService.ajouterUtilisateur(user);
    }

    @GetMapping("/getUsers")
    public List<User> getUsers() {
        return userService.recupererTousLesUtilisateurs();
    }

    @GetMapping("/getUserById/{id}")
    public User getUserById(@PathVariable("id") Long id) {
        return userService.recupererUtilisateurParId(id);
    }

    @PutMapping("/updateUser/{id}")
    public User updateUser(@PathVariable("id") Long id, @RequestBody User user) {
        return userService.modifierUtilisateur(id, user);
    }

    @DeleteMapping("/deleteUser/{id}")
    public void deleteUser(@PathVariable("id") Long id) {
        userService.supprimerUtilisateur(id);
    }
}