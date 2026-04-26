package com.beforeitgoes.backend.Entities;

public enum VendorBadge {
    TOP_VENDOR,     // successRate >= 60%
    NORMAL,         // 30% <= successRate < 60%
    LOW_PERFORMER   // successRate < 30%
}
