import { OrderItemResponseDTO } from "./OrderItemResponseDTO.js";

export class OrderResponseDTO {

  id;
  customerId;
  status;
  totalCents;
  items;
  createdAt;
  updatedAt;

  constructor(order) {
    this.id = order.id;
    this.customerId = order.customerId;
    this.status = order.status;
    this.totalCents = order.totalCents;
    this.items = OrderItemResponseDTO.fromList(order.items);
    this.createdAt = order.createdAt;
    this.updatedAt = order.updatedAt;
  }

  static fromEntity(order) {
    return new OrderResponseDTO(order);
  }

  static fromList(orders) {
    return orders.map((order) => new OrderResponseDTO(order));
  }
}
