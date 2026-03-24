package com.beforeitgoes.backend.Services;

import com.beforeitgoes.backend.Entities.Role;

import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class OpeningHoursSupport {

    private static final DateTimeFormatter TIME_FORMATTER = DateTimeFormatter.ofPattern("HH:mm");
    private static final Pattern LEGACY_HOURS_PATTERN = Pattern.compile(
            "(\\d{1,2})(?::(\\d{2}))?\\s*[h:]?\\s*[-–]\\s*(\\d{1,2})(?::(\\d{2}))?\\s*[h:]?",
            Pattern.CASE_INSENSITIVE
    );

    private OpeningHoursSupport() {
    }

    public static Schedule resolveSchedule(Role role, String openingTime, String closingTime) {
        if (role != Role.VENDOR && role != Role.RECYCLE_PARTNER) {
            return new Schedule(null, null);
        }

        String normalizedOpening = normalize(openingTime);
        String normalizedClosing = normalize(closingTime);

        if (normalizedOpening == null || normalizedClosing == null) {
            throw new IllegalArgumentException("Opening time and closing time are required for this account type.");
        }

        LocalTime parsedOpening = parseTime(normalizedOpening, "Opening time must use the HH:mm format.");
        LocalTime parsedClosing = parseTime(normalizedClosing, "Closing time must use the HH:mm format.");

        if (!parsedClosing.isAfter(parsedOpening)) {
            throw new IllegalArgumentException("Closing time must be after opening time.");
        }

        return new Schedule(parsedOpening, parsedClosing);
    }

    public static String formatTime(LocalTime time) {
        return time == null ? null : time.format(TIME_FORMATTER);
    }

    public static String formatRange(LocalTime openingTime, LocalTime closingTime) {
        return openingTime == null || closingTime == null ? null : formatTime(openingTime) + " - " + formatTime(closingTime);
    }

    public static Schedule resolveEffectiveSchedule(LocalTime openingTime, LocalTime closingTime, String legacyOpeningHours) {
        if (openingTime != null && closingTime != null) {
            return new Schedule(openingTime, closingTime);
        }

        return parseLegacySchedule(legacyOpeningHours).orElse(new Schedule(openingTime, closingTime));
    }

    private static Optional<Schedule> parseLegacySchedule(String legacyOpeningHours) {
        String normalized = normalize(legacyOpeningHours);
        if (normalized == null) {
            return Optional.empty();
        }

        Matcher matcher = LEGACY_HOURS_PATTERN.matcher(normalized);
        if (!matcher.find()) {
            return Optional.empty();
        }

        Integer openingHour = parseNumber(matcher.group(1));
        Integer openingMinute = parseMinute(matcher.group(2));
        Integer closingHour = parseNumber(matcher.group(3));
        Integer closingMinute = parseMinute(matcher.group(4));

        if (openingHour == null || closingHour == null) {
            return Optional.empty();
        }

        try {
            LocalTime parsedOpening = LocalTime.of(openingHour, openingMinute);
            LocalTime parsedClosing = LocalTime.of(closingHour, closingMinute);
            if (!parsedClosing.isAfter(parsedOpening)) {
                return Optional.empty();
            }
            return Optional.of(new Schedule(parsedOpening, parsedClosing));
        } catch (RuntimeException exception) {
            return Optional.empty();
        }
    }

    private static LocalTime parseTime(String value, String message) {
        try {
            return LocalTime.parse(value, TIME_FORMATTER);
        } catch (DateTimeParseException exception) {
            throw new IllegalArgumentException(message);
        }
    }

    private static String normalize(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private static Integer parseNumber(String value) {
        try {
            return value == null ? null : Integer.parseInt(value);
        } catch (NumberFormatException exception) {
            return null;
        }
    }

    private static Integer parseMinute(String value) {
        Integer minute = parseNumber(value);
        return minute == null ? 0 : minute;
    }

    public record Schedule(LocalTime openingTime, LocalTime closingTime) {
    }
}
