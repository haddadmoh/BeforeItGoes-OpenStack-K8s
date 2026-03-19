package com.beforeitgoes.backend.Controllers;

import com.beforeitgoes.backend.Entities.Role;
import com.beforeitgoes.backend.Entities.Status;
import com.beforeitgoes.backend.dto.common.ApiMessageResponse;
import com.beforeitgoes.backend.dto.users.UserDetailsResponseDto;
import com.beforeitgoes.backend.dto.users.UserListResponseDto;
import com.beforeitgoes.backend.Services.AdminUserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/users")
public class AdminUserController {

    private final AdminUserService adminUserService;

    public AdminUserController(AdminUserService adminUserService) {
        this.adminUserService = adminUserService;
    }

    @GetMapping
    public ResponseEntity<List<UserListResponseDto>> getUsers(
            @RequestParam(name = "q", required = false) String query,
            @RequestParam(name = "role", required = false) Role role,
            @RequestParam(name = "status", required = false) Status status
    ) {
        return ResponseEntity.ok(adminUserService.getUsers(query, role, status));
    }

    @GetMapping("/{id}")
    public ResponseEntity<UserDetailsResponseDto> getUserDetails(@PathVariable Long id) {
        return ResponseEntity.ok(adminUserService.getUserDetails(id));
    }

    @PutMapping("/{id}/block")
    public ResponseEntity<ApiMessageResponse> blockUser(@PathVariable Long id) {
        adminUserService.blockUser(id);
        return ResponseEntity.ok(new ApiMessageResponse("User blocked successfully."));
    }

    @PutMapping("/{id}/unblock")
    public ResponseEntity<ApiMessageResponse> unblockUser(@PathVariable Long id) {
        adminUserService.unblockUser(id);
        return ResponseEntity.ok(new ApiMessageResponse("User unblocked successfully."));
    }
}
