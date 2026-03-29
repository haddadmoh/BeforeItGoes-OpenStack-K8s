package com.beforeitgoes.backend.Controllers;

import com.beforeitgoes.backend.Services.WeatherService;
import com.beforeitgoes.backend.dto.weather.CurrentUserWeatherDto;
import com.beforeitgoes.backend.dto.weather.PickupSuggestionDto;
import com.beforeitgoes.backend.dto.weather.VendorWeatherDto;
import com.beforeitgoes.backend.security.CustomUserDetails;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/weather")
public class WeatherController {

    private final WeatherService weatherService;

    public WeatherController(WeatherService weatherService) {
        this.weatherService = weatherService;
    }

    @GetMapping("/vendors")
    public ResponseEntity<List<VendorWeatherDto>> getVendorsWeather() {
        return ResponseEntity.ok(weatherService.getVendorWeatherSummaries());
    }

    @GetMapping("/vendor/{vendorId}")
    public ResponseEntity<VendorWeatherDto> getVendorWeather(@PathVariable Long vendorId) {
        return ResponseEntity.ok(weatherService.getVendorWeather(vendorId));
    }

    @GetMapping("/pickup-suggestion/{vendorId}")
    public ResponseEntity<PickupSuggestionDto> getPickupSuggestion(@PathVariable Long vendorId) {
        return ResponseEntity.ok(weatherService.getPickupSuggestion(vendorId));
    }

    @GetMapping("/me")
    public ResponseEntity<CurrentUserWeatherDto> getCurrentUserWeather(
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(weatherService.getCurrentUserWeather(currentUser.getUsername()));
    }
}
