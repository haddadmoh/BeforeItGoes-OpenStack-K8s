package com.beforeitgoes.backend.Services;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.Status;
import com.beforeitgoes.backend.Entities.User;
import com.beforeitgoes.backend.Repositories.UserRepository;
import com.beforeitgoes.backend.dto.users.UserDetailsResponseDto;
import com.beforeitgoes.backend.dto.users.UserListResponseDto;
import com.beforeitgoes.backend.dto.users.UserMapper;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AdminUserService {

    private final UserRepository userRepository;
    private final UserAccountService userAccountService;

    public AdminUserService(UserRepository userRepository, UserAccountService userAccountService) {
        this.userRepository = userRepository;
        this.userAccountService = userAccountService;
    }

    public List<UserListResponseDto> getUsers(String query, Role role, Status status) {
        return userRepository.findAll(UserSpecifications.filterBy(query, role, status), Sort.by(Sort.Direction.DESC, "createdAt"))
                .stream()
                .map(UserMapper::toListResponseDto)
                .toList();
    }

    public UserDetailsResponseDto getUserDetails(Long id) {
        return UserMapper.toDetailsResponseDto(userAccountService.getRequiredById(id));
    }

    public void blockUser(Long id) {
        User user = userAccountService.getRequiredById(id);
        userAccountService.blockUser(user);
        userAccountService.save(user);
    }

    public void unblockUser(Long id) {
        User user = userAccountService.getRequiredById(id);
        userAccountService.unblockUser(user);
        userAccountService.save(user);
    }
}
