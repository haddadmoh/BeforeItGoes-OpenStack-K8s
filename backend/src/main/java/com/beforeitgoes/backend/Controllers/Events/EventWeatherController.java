package com.beforeitgoes.backend.Controllers.Events;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;

@RestController
@RequestMapping("/weather")
public class EventWeatherController {

    @Value("${event.weather.api.key}")
    private String apiKey;

    private final RestTemplate restTemplate;

    public EventWeatherController(RestTemplate restTemplate) {
        this.restTemplate = restTemplate;
    }

    @GetMapping("/forecast")
    public ResponseEntity<String> getForecast() {
        String url = "https://api.openweathermap.org/data/2.5/forecast"
                + "?lat=36.8065&lon=10.1815&appid=" + apiKey
                + "&units=metric&cnt=40";
        String response = restTemplate.getForObject(url, String.class);
        return ResponseEntity.ok(response);
    }
}