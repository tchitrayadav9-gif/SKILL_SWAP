import React from "react";
import { Star } from "lucide-react";

export default function StarRating({ rating = 0, count }) {
  const rounded = Math.round(rating || 0);
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: "0.2rem" }}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={15}
          fill={star <= rounded ? "#F59E0B" : "none"}
          color={star <= rounded ? "#F59E0B" : "#CBD5E1"}
        />
      ))}
      <span style={{ fontSize: "0.85rem", color: "var(--muted)", marginLeft: "0.25rem" }}>
        {rating ? Number(rating).toFixed(1) : "No ratings"}
        {typeof count === "number" ? ` (${count})` : ""}
      </span>
    </span>
  );
}
