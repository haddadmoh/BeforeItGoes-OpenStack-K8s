package com.beforeitgoes.backend.dto.recommendation;

public class RecommendationRequest {

    private String role;
    private int previous_subscriptions_count;
    private int has_active_subscription;
    private String last_plan_type;
    private double renewal_rate;
    private int days_since_last_subscription;
    private int prefers_discount;
    private int popularity_sensitivity;

    public RecommendationRequest() {
    }

    public RecommendationRequest(String role, int previous_subscriptions_count, int has_active_subscription,
                                 String last_plan_type, double renewal_rate, int days_since_last_subscription,
                                 int prefers_discount, int popularity_sensitivity) {
        this.role = role;
        this.previous_subscriptions_count = previous_subscriptions_count;
        this.has_active_subscription = has_active_subscription;
        this.last_plan_type = last_plan_type;
        this.renewal_rate = renewal_rate;
        this.days_since_last_subscription = days_since_last_subscription;
        this.prefers_discount = prefers_discount;
        this.popularity_sensitivity = popularity_sensitivity;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public int getPrevious_subscriptions_count() {
        return previous_subscriptions_count;
    }

    public void setPrevious_subscriptions_count(int previous_subscriptions_count) {
        this.previous_subscriptions_count = previous_subscriptions_count;
    }

    public int getHas_active_subscription() {
        return has_active_subscription;
    }

    public void setHas_active_subscription(int has_active_subscription) {
        this.has_active_subscription = has_active_subscription;
    }

    public String getLast_plan_type() {
        return last_plan_type;
    }

    public void setLast_plan_type(String last_plan_type) {
        this.last_plan_type = last_plan_type;
    }

    public double getRenewal_rate() {
        return renewal_rate;
    }

    public void setRenewal_rate(double renewal_rate) {
        this.renewal_rate = renewal_rate;
    }

    public int getDays_since_last_subscription() {
        return days_since_last_subscription;
    }

    public void setDays_since_last_subscription(int days_since_last_subscription) {
        this.days_since_last_subscription = days_since_last_subscription;
    }

    public int getPrefers_discount() {
        return prefers_discount;
    }

    public void setPrefers_discount(int prefers_discount) {
        this.prefers_discount = prefers_discount;
    }

    public int getPopularity_sensitivity() {
        return popularity_sensitivity;
    }

    public void setPopularity_sensitivity(int popularity_sensitivity) {
        this.popularity_sensitivity = popularity_sensitivity;
    }
}