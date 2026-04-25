package com.beforeitgoes.backend.Services.servicesMarketPlace;

import com.beforeitgoes.backend.dto.dtoMarketPlace.AdminAnalyticsDTO;
import com.beforeitgoes.backend.dto.dtoMarketPlace.VendorAnalyticsDTO;

public interface AnalyticsService {
    VendorAnalyticsDTO getVendorAnalytics(String vendorEmail);
    AdminAnalyticsDTO  getAdminAnalytics();
}
