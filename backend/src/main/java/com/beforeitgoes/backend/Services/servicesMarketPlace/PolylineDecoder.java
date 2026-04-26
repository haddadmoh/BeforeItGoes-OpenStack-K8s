package com.beforeitgoes.backend.Services.servicesMarketPlace;

import java.util.ArrayList;
import java.util.List;

/**
 * Decodes a Google Maps encoded polyline string into a list of lat/lng coordinates.
 * Algorithm: https://developers.google.com/maps/documentation/utilities/polylinealgorithm
 */
public final class PolylineDecoder {

    private PolylineDecoder() {}

    public record LatLng(double lat, double lng) {}

    public static List<LatLng> decode(String encoded) {
        List<LatLng> path = new ArrayList<>();
        if (encoded == null || encoded.isEmpty()) return path;

        int index = 0, len = encoded.length();
        int lat = 0, lng = 0;

        while (index < len) {
            int b, shift = 0, result = 0;
            do {
                b = encoded.charAt(index++) - 63;
                result |= (b & 0x1f) << shift;
                shift += 5;
            } while (b >= 0x20);
            lat += ((result & 1) != 0 ? ~(result >> 1) : (result >> 1));

            shift = 0;
            result = 0;
            do {
                b = encoded.charAt(index++) - 63;
                result |= (b & 0x1f) << shift;
                shift += 5;
            } while (b >= 0x20);
            lng += ((result & 1) != 0 ? ~(result >> 1) : (result >> 1));

            path.add(new LatLng(lat / 1E5, lng / 1E5));
        }
        return path;
    }
}
