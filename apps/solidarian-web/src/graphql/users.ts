import { gql } from '@apollo/client';

export const GET_USER_ICON = gql`
  query GetUserIcon($id: ID!) {
    getUserById(id: $id) {
      userIconUrl
    }
  }
`;
