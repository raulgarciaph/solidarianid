import { gql } from '@apollo/client';

export const USER_LOGIN = gql`
  query UserLogin($email: String!, $password: String!) {
    userLogin(input: { email: $email, password: $password }) {
      accessToken
      user {
        id
        username
        userIconUrl
      }
    }
  }
`;

export const CREATE_USER = gql`
  mutation CreateUser(
    $name: String!
    $surname: String!
    $surname2: String
    $email: String!
    $username: String!
    $password: String!
    $birthdate: String!
  ) {
    createUser(
      input: {
        name: $name
        surname: $surname
        surname2: $surname2
        email: $email
        username: $username
        password: $password
        birthdate: $birthdate
      }
    ) {
      accessToken
      user {
        id
        username
        userIconUrl
      }
    }
  }
`;
