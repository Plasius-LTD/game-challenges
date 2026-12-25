/** Metadata consumed by the shared release-notes helper. */
export interface ReleaseMetadata {
  version:string;
  date:string;
  tag:string;
  repository:string;
}
export function assertChangelog(changelog:string,version?:string):void;
export function promoteChangelog(changelog:string,metadata:ReleaseMetadata):string;
export function runChangelogCommand(args:readonly string[]):void;
