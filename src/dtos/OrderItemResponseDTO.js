export class OrderItemResponseDTO {

  id;
  ticketTypeId;
  quantity;
  unitPriceCents;
  subtotalCents;

  constructor(orderItem) {
    this.id = orderItem.id;
    this.ticketTypeId = orderItem.ticketTypeId;
    this.quantity = orderItem.quantity;
    this.unitPriceCents = orderItem.unitPriceCents;
    this.subtotalCents = orderItem.quantity * orderItem.unitPriceCents;
  }

  static fromEntity(orderItem) {
    return new OrderItemResponseDTO(orderItem);
  }

  static fromList(orderItems) {
    return orderItems.map((orderItem) => new OrderItemResponseDTO(orderItem));
  }
}
