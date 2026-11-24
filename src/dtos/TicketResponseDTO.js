export class TicketResponseDTO {

  id;
  code;

  constructor(ticket) {
    this.id = ticket.id;
    this.code = ticket.code;
  }

  static fromEntity(ticket) {
    return new TicketResponseDTO(ticket);
  }

  static fromList(tickets) {
    return tickets.map((ticket) => new TicketResponseDTO(ticket));
  }
}
