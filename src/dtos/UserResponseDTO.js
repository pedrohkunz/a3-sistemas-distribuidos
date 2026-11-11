export class UserResponseDTO {

  id;
  email;
  name;
  role;
  version;
  createdAt;
  updatedAt;

  constructor(user) {
    this.id = user.id;
    this.email = user.email;
    this.name = user.name;
    this.role = user.role;
    this.version = user.version;
    this.createdAt = user.createdAt;
    this.updatedAt = user.updatedAt;
  }

  static fromEntity(user) {
    return new UserResponseDTO(user);
  }

  static fromList(users) {
    return users.map((user) => new UserResponseDTO(user));
  }
}
