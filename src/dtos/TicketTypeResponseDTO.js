export class TicketTypeResponseDTO {

  id;
  eventId;
  name;
  priceCents;
  totalQuantity;
  availableQuantity;
  version;
  createdAt;
  updatedAt;

  constructor(ticketType) {
    this.id = ticketType.id;
    this.eventId = ticketType.eventId;
    this.name = ticketType.name;
    this.priceCents = ticketType.priceCents;
    this.totalQuantity = ticketType.totalQuantity;
    this.availableQuantity = ticketType.availableQuantity;
    this.version = ticketType.version;
    this.createdAt = ticketType.createdAt;
    this.updatedAt = ticketType.updatedAt;
  }

  static fromEntity(ticketType) {
    return new TicketTypeResponseDTO(ticketType);
  }

  static fromList(ticketTypes) {
    return ticketTypes.map((ticketType) => new TicketTypeResponseDTO(ticketType));
  }
}
