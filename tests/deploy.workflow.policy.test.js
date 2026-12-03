import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseDocument } from "yaml";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const workflow = parseDocument(fs.readFileSync(path.join(__dirname, "..", ".github", "workflows", "deploy.yml"), "utf8")).toJSON();
const trigger = workflow.on || workflow.true;
const expectedIf = [
  "github.event.workflow_run.conclusion == 'success'",
  "github.event.workflow_run.event == 'push'",
  "github.event.workflow_run.head_branch == 'main'",
  "github.event.workflow_run.head_repository.full_name == github.repository",
].join(" && ");
const expectedExpression = '$' + '{{ ' + expectedIf + ' }}';
const normalize = value => String(value).replace(/\s+/g, " ").trim();

const valid = {
  eventName: "workflow_run",
  workflowName: "Run Tests",
  workflowRunType: "completed",
  headBranch: "main",
  workflowRunConclusion: "success",
  upstreamEvent: "push",
  headRepository: "owner/site",
  repository: "owner/site",
};

function canDeployForEvent(event) {
  const run = trigger?.workflow_run;
  return Boolean(run &&
    event.eventName === "workflow_run" &&
    run.workflows.includes(event.workflowName) &&
    run.types.includes(event.workflowRunType) &&
    run.branches.includes(event.headBranch) &&
    normalize(workflow.jobs.deploy.if) === expectedExpression &&
    event.workflowRunConclusion === "success" &&
    event.upstreamEvent === "push" &&
    event.headBranch === "main" &&
    event.headRepository === event.repository &&
    Boolean(event.repository));
}

describe("deploy workflow policy", () => {
  it("is triggered only by Run Tests workflow completion on main", () => {
    expect(trigger.workflow_run.workflows).toEqual(["Run Tests"]);
    expect(trigger.workflow_run.types).toEqual(["completed"]);
    expect(trigger.workflow_run.branches).toEqual(["main"]);
    expect(Object.keys(trigger)).toEqual(["workflow_run"]);
  });

  it("deploys only successful tested SHA from same-repository push to main", () => {
    const deployJob = workflow.jobs.deploy;
    expect(normalize(deployJob.if)).toBe(expectedExpression);
    expect(deployJob.env.DEPLOY_SHA).toBe('$' + '{{ github.event.workflow_run.head_sha }}');
    const checkout = deployJob.steps.find(step => step.uses === "actions/checkout@v4");
    expect(checkout?.with?.ref).toBe('$' + '{{ github.event.workflow_run.head_sha }}');
  });

  it("simulates the allowed event and rejects all mismatched fields", () => {
    expect(canDeployForEvent(valid)).toBe(true);
    for (const change of [
      {workflowRunConclusion: "failure"}, {workflowRunConclusion: "cancelled"},
      {eventName: "workflow_dispatch"}, {upstreamEvent: "pull_request"},
      {upstreamEvent: "workflow_dispatch"}, {headBranch: "feature"},
      {headRepository: "fork/site"}, {headRepository: undefined},
      {workflowName: "Other workflow"}, {workflowRunType: "requested"},
    ]) expect(canDeployForEvent({...valid, ...change})).toBe(false);
  });
});
