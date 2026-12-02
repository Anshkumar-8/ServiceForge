package com.serviceforge.model;

public class Part {

    private final Long id;
    private final String sku;
    private final String name;
    private final int quantityOnHand;

    /** Additive: numeric id (Feature 2, D3) alongside the sku used by the MCP consumer. */
    public Part(Long id, String sku, String name, int quantityOnHand) {
        this.id = id;
        this.sku = sku;
        this.name = name;
        this.quantityOnHand = quantityOnHand;
    }

    public Part(String sku, String name, int quantityOnHand) {
        this(null, sku, name, quantityOnHand);
    }

    public Long getId() {
        return id;
    }

    public String getSku() {
        return sku;
    }

    public String getName() {
        return name;
    }

    /** On-hand stock. Never decremented by reservations; availability is derived. */
    public int getQuantityOnHand() {
        return quantityOnHand;
    }
}
