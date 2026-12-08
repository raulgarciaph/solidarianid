import { Injectable, Inject } from '@nestjs/common';
import { Driver, int } from 'neo4j-driver';
import {
  CommunityGraphRepository,
  UserStats,
} from '../../../../domain/repositories/community-graph.repository';
import { Community } from '../../../../domain/entities/community.model';
import { UniqueEntityID } from '@app/shared';
import { NEO4J_DRIVER } from '../neo4j-connection.module';
import { Comment } from 'apps/community-service/src/domain/entities/comment.model';

@Injectable()
export class Neo4jCommunityRepository implements CommunityGraphRepository {
  constructor(@Inject(NEO4J_DRIVER) private readonly driver: Driver) {}

  async syncCommunity(community: Community): Promise<void> {
    const session = this.driver.session();

    const query = `
      // 1. SAVE COMMUNITY PROPERTIES
      MERGE (c:Community { id: $id })
      SET c.name = $name,
          c.description = $description,
          c.ubi = $ubi,
          c.active = $active,
          c.creationYear = $creationYear,
          c.bannerUrl = $bannerUrl

      WITH c

      // 2. SYNC ADMINISTRATORS
      CALL {
          WITH c
          OPTIONAL MATCH (c)<-[r:ADMINISTERS]-(:User)
          DELETE r

          WITH c
          UNWIND $admins AS adminObj
          MERGE (u:User { id: adminObj.id })
          SET u.name = adminObj.name
          MERGE (u)-[:ADMINISTERS { date: datetime() }]->(c)
      }

      WITH c
      CALL {
          WITH c
          OPTIONAL MATCH (c)-[:HAS_CAUSE]->(oldCause)
          OPTIONAL MATCH (oldCause)-[:HAS_ACTION]->(oldAction)
          DETACH DELETE oldCause, oldAction
          WITH c
          UNWIND $causes AS causeData
          MERGE (ca:Cause { id: causeData.id })
          SET ca.name = causeData.name,
              ca.description = causeData.description,
              ca.ubi = causeData.ubi,
              ca.objectives = causeData.objectives,
              ca.ods = causeData.ods,
              ca.status = causeData.status,
              ca.deadline = causeData.deadline
          MERGE (c)-[:HAS_CAUSE]->(ca)

          FOREACH (actionData IN causeData.actions |
            MERGE (ac:Action { id: actionData.id })
            SET ac.name = actionData.name,
                ac.description = actionData.description,
                ac.ubi = actionData.ubi,
                ac.type = actionData.type,
                ac.startDate = actionData.startDate,
                ac.endDate = actionData.endDate
            MERGE (ca)-[:HAS_ACTION]->(ac)

            FOREACH (participantObj IN actionData.participants |
              MERGE (u:User { id: participantObj.id })
              SET u.name = participantObj.name
              MERGE (u)-[:PARTICIPATED { date: datetime() }]->(ac)
            )
          )
      }

      WITH c

      // 3. SYNC MEMBERS
      CALL {
          WITH c
          OPTIONAL MATCH (m:User)-[rM:MEMBER]->(c)
          DELETE rM

          WITH c
          UNWIND $members AS memberObj
          MERGE (u:User { id: memberObj.id })
          SET u.name = memberObj.name
          MERGE (u)-[:MEMBER { date: datetime() }]->(c)
      }

      RETURN c
    `;

    const params = {
      id: community.id.value,
      name: community.name,
      description: community.description,
      ubi: community.ubi,
      active: community.active,
      creationYear: community.creationYear.toISOString(),
      bannerUrl: community.bannerUrl,
      admins: community.admins.map((a) => ({ id: a.id, name: a.name })),
      members: community.members.map((m) => ({ id: m.id, name: m.name })),
      causes: community.causes.map((cause) => ({
        id: cause.id.value,
        name: cause.name,
        description: cause.description,
        ubi: cause.ubi,
        objectives: cause.objectives,
        ods: cause.ods,
        status: cause.status,
        deadline: cause.deadline.toISOString(),
        actions: cause.actions.map((action) => ({
          id: action.id.value,
          name: action.name,
          description: action.description,
          ubi: action.ubi,
          type: action.type,
          startDate: action.startDate.toISOString(),
          endDate: action.endDate.toISOString(),
          participants: action.participants.map((p) => ({
            id: p.id,
            name: p.name,
          })),
        })),
      })),
    };

    try {
      await session.run(query, params);
    } catch (error) {
      console.error('Error syncing community to Neo4j:', error);
      throw error;
    } finally {
      await session.close();
    }
  }

  async deleteCommunity(id: UniqueEntityID): Promise<void> {
    const session = this.driver.session();
    try {
      const query = `
        MATCH (c:Community { id: $id })
        OPTIONAL MATCH (c)-[:HAS_CAUSE|HAS_ACTION*0..2]->(n)
        WITH DISTINCT n
        DETACH DELETE n
      `;
      await session.run(query, { id: id.value });
    } catch (error) {
      console.error('Error deleting community from Neo4j:', error);
      throw error;
    } finally {
      await session.close();
    }
  }

  async getUserHistory(
    userId: string,
  ): Promise<Record<string, Record<string, unknown>[]>> {
    const session = this.driver.session();
    try {
      const query = `
        MATCH (u:User {id: $userId})-[r]->(destino)
        RETURN type(r) as relationType, collect(properties(destino)) as nodes
      `;
      const result = await session.run(query, { userId });
      const history: Record<string, Record<string, unknown>[]> = {};
      result.records.forEach((record) => {
        const relationType = record.get('relationType');
        const nodes = record.get('nodes');
        history[relationType] = nodes;
      });
      return history;
    } catch (error) {
      console.error('Error fetching user history from Neo4j:', error);
      return {};
    } finally {
      await session.close();
    }
  }

  async getUserStats(): Promise<UserStats> {
    const session = this.driver.session();
    try {
      const membersResult = await session.run(`
        MATCH (u:User)-[:MEMBER]->(:Community)
        RETURN count(DISTINCT u) as totalMembers
      `);
      const adminsResult = await session.run(`
        MATCH (u:User)-[:ADMINISTERS]->(:Community)
        RETURN count(DISTINCT u) as totalAdmins
      `);

      const members =
        membersResult.records[0]?.get('totalMembers')?.toNumber?.() ||
        membersResult.records[0]?.get('totalMembers') ||
        0;
      const admins =
        adminsResult.records[0]?.get('totalAdmins')?.toNumber?.() ||
        adminsResult.records[0]?.get('totalAdmins') ||
        0;

      return { members, admins };
    } finally {
      await session.close();
    }
  }

  async addAdminRelationship(
    communityId: string,
    adminId: string,
  ): Promise<void> {
    const session = this.driver.session();
    try {
      await session.run(
        `
        MATCH (c:Community {id: $communityId})
        MERGE (u:User {id: $adminId})
        MERGE (u)-[:ADMINISTERS]->(c)
        `,
        { communityId, adminId },
      );
    } catch (error) {
      console.error('Error adding admin relationship in Neo4j:', error);
      throw error;
    } finally {
      await session.close();
    }
  }

  async removeAdminRelationship(
    communityId: string,
    adminId: string,
  ): Promise<void> {
    const session = this.driver.session();
    try {
      await session.run(
        `
        MATCH (u:User {id: $adminId})-[r:ADMINISTERS]->(c:Community {id: $communityId})
        DELETE r
        `,
        { communityId, adminId },
      );
    } catch (error) {
      console.error('Error removing admin relationship in Neo4j:', error);
      throw error;
    } finally {
      await session.close();
    }
  }

  async removeUserFromAllCommunities(userId: string): Promise<void> {
    const session = this.driver.session();
    try {
      await session.run(
        `
        MATCH (u:User {id: $userId})
        DETACH DELETE u
        `,
        { userId },
      );
    } catch (error) {
      console.error('Error deleting user node from Neo4j:', error);
      throw error;
    } finally {
      await session.close();
    }
  }

  async sendComment(communityId: string, comment: Comment): Promise<undefined> {
    const session = this.driver.session();
    try {
      await session.run(
        `
        MATCH (c:Community {id: $communityId})
        MERGE (u:User {id: $userId})
        SET u.name = $username
        CREATE (u)-[r:SENT_MESSAGE {
          messageId: $messageId,
          content:   $content,
          timestamp: datetime()
        }]->(c)
        RETURN r.messageId AS messageId,
               r.content   AS content,
               toString(r.timestamp) AS timestamp,
               u.id        AS userId,
               u.name      AS username
        `,
        {
          communityId,
          userId: comment.userID,
          username: comment.username,
          content: comment.content,
          messageId: comment.id.value,
        },
      );
    } catch (error) {
      console.error('Error saving message to Neo4j:', error);
      throw error;
    } finally {
      await session.close();
    }
  }

  async getCommunityComments(
    communityId: string,
    limit = 50,
    offset = 0,
  ): Promise<Comment[]> {
    const session = this.driver.session();
    try {
      const result = await session.run(
        `
        MATCH (u:User)-[r:SENT_MESSAGE]->(c:Community {id: $communityId})
        RETURN u.id        AS userId,
               u.name      AS username,
               r.messageId AS messageId,
               r.content   AS content,
               toString(r.timestamp) AS timestamp
        ORDER BY r.timestamp DESC
        SKIP  $offset
        LIMIT $limit
        `,
        {
          communityId,
          offset: int(offset),
          limit: int(limit),
        },
      );
      const comments: Comment[] = [];
      for (const record of result.records) {
        const commentOrError = Comment.create(
          {
            content: record.get('content'),
            userID: record.get('userId'),
            username: record.get('username'),
            timestamp: record.get('timestamp'),
          },
          UniqueEntityID.create(record.get('messageId')),
        );
        if (commentOrError.isRight()) {
          comments.push(commentOrError.value);
        }
      }
      return comments;
    } catch (error) {
      console.error('Error fetching messages from Neo4j:', error);
      throw error;
    } finally {
      await session.close();
    }
  }

  async getUserComments(
    userId: string,
    limit = 50,
    offset = 0,
  ): Promise<Comment[]> {
    const session = this.driver.session();
    try {
      const result = await session.run(
        `
        MATCH (u:User {id: $userId})-[r:SENT_MESSAGE]->(c:Community)
        RETURN u.id        AS userId,
               u.name      AS username,
               r.messageId AS messageId,
               r.content   AS content,
               toString(r.timestamp) AS timestamp
        ORDER BY r.timestamp DESC
        SKIP  $offset
        LIMIT $limit
        `,
        {
          userId,
          offset: int(offset),
          limit: int(limit),
        },
      );
      const comments: Comment[] = [];
      for (const record of result.records) {
        const commentOrError = Comment.create(
          {
            content: record.get('content'),
            userID: record.get('userId'),
            username: record.get('username'),
            timestamp: record.get('timestamp'),
          },
          UniqueEntityID.create(record.get('messageId')),
        );
        if (commentOrError.isRight()) {
          comments.push(commentOrError.value);
        }
      }
      return comments;
    } catch (error) {
      console.error('Error fetching user comments from Neo4j:', error);
      throw error;
    } finally {
      await session.close();
    }
  }
}
