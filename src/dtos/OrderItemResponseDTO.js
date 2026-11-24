import { TicketResponseDTO } from "./TicketResponseDTO.js";

export class OrderItemResponseDTO {

  id;
  ticketTypeId;
  quantity;
  unitPriceCents;
  subtotalCents;
  tickets;

  constructor(orderItem) {
    this.id = orderItem.id;
    this.ticketTypeId = orderItem.ticketTypeId;
    this.quantity = orderItem.quantity;
    this.unitPriceCents = orderItem.unitPriceCents;
    this.subtotalCents = orderItem.quantity * orderItem.unitPriceCents;
    this.tickets = TicketResponseDTO.fromList(orderItem.tickets ?? []);
  }

  static fromEntity(orderItem) {
    return new OrderItemResponseDTO(orderItem);
  }

  static fromList(orderItems) {
    return orderItems.map((orderItem) => new OrderItemResponseDTO(orderItem));
  }
}
