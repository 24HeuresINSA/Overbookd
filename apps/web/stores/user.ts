import type { Consumer, VolunteerWithAssignmentStats } from "@overbookd/http";
import type {
  Friend,
  User,
  UserPersonalData,
  UserUpdateForm,
  UserWithAccountStatus,
  UserWithProfilePicture,
  UserWithTeams,
} from "@overbookd/user";
import { AssignmentsRepository } from "~/repositories/assignment/assignments.repository";
import { UserRepository } from "~/repositories/user.repository";
import {
  castUserPersonalDataWithDate,
  castUserWithAccountStatusWithDate,
} from "~/utils/http/cast-date/user.utils";
import { isHttpError } from "~/utils/http/http-error.utils";

type State = {
  selectedUser?: UserPersonalData;
  selectedUserFriends: UserWithTeams[];
  personalAccountConsumers: Consumer[];
  transferPayees: UserWithProfilePicture[];
  volunteers: UserPersonalData[];
  volunteersWithAssignmentStats: VolunteerWithAssignmentStats[];
  adherents: User[];
  activityAuthors: User[];
  taskAuthors: User[];
  allUsers: UserWithAccountStatus[];
  potentialFriends: User[];
  myFriends: Friend[];
};

export const useUserStore = defineStore("user", {
  state: (): State => ({
    selectedUser: undefined,
    selectedUserFriends: [],
    personalAccountConsumers: [],
    transferPayees: [],
    volunteers: [],
    volunteersWithAssignmentStats: [],
    adherents: [],
    activityAuthors: [],
    taskAuthors: [],
    allUsers: [],
    potentialFriends: [],
    myFriends: [],
  }),
  actions: {
    setSelectedUser(user: UserPersonalData) {
      this.selectedUser = user;
    },

    async fetchSelectedUserFriends() {
      if (!this.selectedUser) return (this.selectedUserFriends = []);
      const res = await UserRepository.getUserFriends(this.selectedUser.id);
      if (isHttpError(res)) return;
      this.selectedUserFriends = res;
    },

    async fetchVolunteers() {
      const res = await UserRepository.getVolunteers();
      if (isHttpError(res)) return;
      this.volunteers = res.map(castUserPersonalDataWithDate);
    },

    async fetchAllUsers() {
      const res = await UserRepository.getAllUsers();
      if (isHttpError(res)) return;
      this.allUsers = res.map(castUserWithAccountStatusWithDate);
    },

    async fetchAdherents() {
      const res = await UserRepository.getAdherents();
      if (isHttpError(res)) return;
      this.adherents = res;
    },

    async fetchActivityAuthors() {
      const res = await UserRepository.getActivityAuthors();
      if (isHttpError(res)) return;
      this.activityAuthors = res;
    },

    async fetchTaskAuthors() {
      const res = await UserRepository.getTaskAuthors();
      if (isHttpError(res)) return;
      this.taskAuthors = res;
    },

    async fetchAllVolunteersWithAssignmentStats() {
      const res =
        await AssignmentsRepository.fetchAllVolunteersWithAssignmentStats();
      if (isHttpError(res)) return;
      this.volunteersWithAssignmentStats = res;
    },

    async fetchFriendsFor(userId: number) {
      const res = await UserRepository.getFriendsFor(userId);
      if (isHttpError(res)) return;
      this.potentialFriends = res;
    },

    async fetchMyFriends() {
      const loggedUser = useMyStore().loggedUser;
      if (!loggedUser) return;
      const res = await UserRepository.getUserFriends(loggedUser.id);
      if (isHttpError(res)) return;
      this.myFriends = res;
    },

    async addFriend(friend: User) {
      const res = await UserRepository.addFriend(friend.id);
      if (isHttpError(res)) return;
      sendSuccessNotification(
        `${friend.firstName} a été ajouté à tes ami·e·s 🎉`,
      );
      this.myFriends = [...this.myFriends, res];
      this.potentialFriends = this.potentialFriends.filter(
        ({ id }) => id !== res.id,
      );
    },

    async removeFriend(friend: User) {
      const res = await UserRepository.removeFriend(friend.id);
      if (isHttpError(res)) return;
      sendSuccessNotification(
        `${friend.firstName} a été supprimé de tes ami·e·s 😯`,
      );
      this.myFriends = this.myFriends.filter(({ id }) => id !== friend.id);
      this.potentialFriends = [...this.potentialFriends, friend];
    },

    async addFriendToUser(userId: number, friend: User) {
      const res = await UserRepository.addFriendToUser(userId, friend.id);
      if (isHttpError(res)) return;
      sendSuccessNotification(
        `${friend.firstName} a été ajouté à ses ami·e·s 🎉`,
      );
      if (this.selectedUser?.id === userId) {
        this.selectedUserFriends = [...this.selectedUserFriends, res];
        this.potentialFriends = this.potentialFriends.filter(
          ({ id }) => id !== res.id,
        );
      }
    },

    async removeFriendFromUser(userId: number, friend: User) {
      const res = await UserRepository.removeFriendFromUser(userId, friend.id);
      if (isHttpError(res)) return;
      sendSuccessNotification(
        `${friend.firstName} a été supprimé de ses ami·e·s 😢`,
      );

      if (this.selectedUser?.id === userId) {
        this.selectedUserFriends = this.selectedUserFriends.filter(
          ({ id }) => id !== friend.id,
        );
        this.potentialFriends = [...this.potentialFriends, friend];
      }
    },

    async fetchPersonalAccountConsumers() {
      const res = await UserRepository.getAllPersonalAccountConsumers();
      if (isHttpError(res)) return;
      this.personalAccountConsumers = res;
    },

    async fetchTransferPayees() {
      const res = await UserRepository.getTransferPayees();
      if (isHttpError(res)) return;
      this.transferPayees = res;
    },

    async updateUser(id: number, user: UserUpdateForm) {
      const res = await UserRepository.updateUser(id, user);
      if (isHttpError(res)) return;
      sendSuccessNotification("Profil mis à jour ! 🎉");

      const updated = castUserPersonalDataWithDate(res);
      this._updateVolunteerFromList(updated);

      const myStore = useMyStore();
      if (this.selectedUser?.id === myStore.loggedUser?.id)
        myStore.fetchMyInformations();
    },

    async deleteUser(userId: number) {
      const res = await UserRepository.deleteUser(userId);
      if (isHttpError(res)) return;
      sendSuccessNotification("Utilisateur supprimé ! 🎉");

      this.volunteers = this.volunteers.filter((v) => v.id !== userId);
    },

    async shouldAnonymizeUser(userId: number) {
      const res = await UserRepository.shouldAnonymizeUser(userId);
      if (isHttpError(res)) return false;
      return res;
    },

    async addTeamsToUser(userId: number, teams: string[]) {
      const res = await UserRepository.addTeamsToUser(userId, teams);
      if (isHttpError(res)) return;
      sendSuccessNotification("Equipe(s) ajoutée(s) ! 🎉");

      if (this.selectedUser?.id !== userId) return;
      this.selectedUser = { ...this.selectedUser, teams: res };
      this._updateVolunteerFromList(this.selectedUser);

      const myStore = useMyStore();
      if (this.selectedUser?.id === myStore.loggedUser?.id)
        myStore.fetchMyInformations();
    },

    async removeTeamFromUser(userId: number, team: string) {
      const res = await UserRepository.removeTeamFromUser(userId, team);
      if (isHttpError(res)) return;
      sendSuccessNotification("Equipe retirée ! 🎉");

      if (this.selectedUser?.id !== userId) return;
      this.selectedUser.teams = this.selectedUser.teams.filter(
        (t) => t !== team,
      );
      this._updateVolunteerFromList(this.selectedUser);

      const myStore = useMyStore();
      if (this.selectedUser?.id === myStore.loggedUser?.id)
        myStore.fetchMyInformations();
    },

    async findUserById(id: number) {
      const res = await UserRepository.getUser(id);
      if (isHttpError(res)) return;
      this.selectedUser = castUserPersonalDataWithDate(res);
    },

    _updateVolunteerFromList(volunteer: UserPersonalData) {
      this.volunteers = this.volunteers.map((v) =>
        v.id === volunteer.id ? reactive(volunteer) : v,
      );
      this.allUsers = this.allUsers.map((user) => {
        if (user.id !== volunteer.id) return user;
        const { firstName, lastName, nickname, email, teams } = volunteer;
        return { ...user, firstName, lastName, nickname, email, teams };
      });
    },
  },
});
