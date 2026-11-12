export class EventResponseDTO {

  id;
  organizerId;
  title;
  description;
  venue;
  city;
  startsAt;
  endsAt;
  status;
  version;
  createdAt;
  updatedAt;

  constructor(event) {
    this.id = event.id;
    this.organizerId = event.organizerId;
    this.title = event.title;
    this.description = event.description;
    this.venue = event.venue;
    this.city = event.city;
    this.startsAt = event.startsAt;
    this.endsAt = event.endsAt;
    this.status = event.status;
    this.version = event.version;
    this.createdAt = event.createdAt;
    this.updatedAt = event.updatedAt;
  }

  static fromEntity(event) {
    return new EventResponseDTO(event);
  }

  static fromList(events) {
    return events.map((event) => new EventResponseDTO(event));
  }
}
