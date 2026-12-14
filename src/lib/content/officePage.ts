/**
 * one office page in any edition: the id the registry keys by and the label
 * the app shows. Editions extend this with the flags their book prints.
 */
export type OfficePage<TId extends string = string> = {
  id: TId;
  name: string;
};
