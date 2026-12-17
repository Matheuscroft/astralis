/**
 * Chuvas de meteoros: a única parte do calendário que não sai de um cálculo puro.
 *
 * Fonte: International Meteor Organization (IMO), "2027 Meteor Shower Calendar", tabela 5,
 * "Working List of Visual Meteor Showers". https://www.imo.net/files/meteor-shower/cal2027.pdf
 * Conferida em 16/12/2026.
 *
 * A IMO define cada pico pela longitude do Sol (equinócio 2000.0), e não por um dia fixo. Com ela
 * o script acha a data certa em qualquer ano. Ascensão reta e declinação dizem de que ponto do céu
 * os meteoros parecem sair, o radiante; com isso dá para saber se ele sobe no céu de cada cidade.
 */
export interface ChuvaDeMeteoros {
  id: string;
  nome: string;
  longitudeSolar: number;
  ascensaoRetaGraus: number;
  declinacaoGraus: number;
}

export const CHUVAS: ChuvaDeMeteoros[] = [
  { id: 'quadrantideas', nome: 'Quadrântidas', longitudeSolar: 283.15, ascensaoRetaGraus: 230, declinacaoGraus: 49 },
  { id: 'lirideas', nome: 'Líridas', longitudeSolar: 32.32, ascensaoRetaGraus: 271, declinacaoGraus: 34 },
  { id: 'eta-aquarideas', nome: 'Eta Aquáridas', longitudeSolar: 45.5, ascensaoRetaGraus: 338, declinacaoGraus: -1 },
  { id: 'delta-aquarideas-do-sul', nome: 'Delta Aquáridas do Sul', longitudeSolar: 128, ascensaoRetaGraus: 340, declinacaoGraus: -16 },
  { id: 'perseidas', nome: 'Perseidas', longitudeSolar: 140.0, ascensaoRetaGraus: 48, declinacaoGraus: 58 },
  { id: 'orionideas', nome: 'Oriônidas', longitudeSolar: 208, ascensaoRetaGraus: 95, declinacaoGraus: 16 },
  { id: 'leonideas', nome: 'Leônidas', longitudeSolar: 235.27, ascensaoRetaGraus: 152, declinacaoGraus: 22 },
  { id: 'geminideas', nome: 'Geminídeas', longitudeSolar: 262.2, ascensaoRetaGraus: 112, declinacaoGraus: 33 },
  { id: 'ursideas', nome: 'Ursídeas', longitudeSolar: 270.7, ascensaoRetaGraus: 217, declinacaoGraus: 76 },
];
