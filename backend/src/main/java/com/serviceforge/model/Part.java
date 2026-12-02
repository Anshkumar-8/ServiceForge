package com.serviceforge.model;

public class Part {

    private final String sku;
    private final String name;
    private final int quantityOnHand;

    public Part(String sku, String name, int quantityOnHand) {
        this.sku = sku;
        this.name = name;
        this.quantityOnHand = quantityOnHand;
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
