# ARCHITECTURE: @replworks/vite-imageforge

## Purpose

- Defines how settings, token parsing, source rewriting, and URL building are separated.

## Core Concepts

- One URL API builds every URL.
- Source rewriting decides which Options apply; the URL is built when the value of `src` is known, during rendering.

## System Flow

1. The host starts -> C-05 resolves settings -> C-06 keeps them for this run.
2. The host loads an application source file -> C-06 -> C-04 -> C-03 -> rewritten source that calls C-02.
3. The application renders -> C-02 -> C-01 -> URL.

## Components

- C-01 URL Builder
- C-02 Runtime Entry
- C-03 DSL Parser
- C-04 JSX Transformer
- C-05 Settings
- C-06 Host Plugin

## Component Responsibilities

### C-01 URL Builder

- Responsibilities: decide whether a value is eligible; build the Forge URL and its query.
- Inputs: a path or `src` value, Options, settings.
- Outputs: a URL, the unchanged value, or null.
- Ownership boundaries: the only component that builds URLs; reads no environment.

### C-02 Runtime Entry

- Responsibilities: expose the direct function and the function that rewritten source calls, bound to the settings of this run.
- Inputs: calls from application code and rewritten source.
- Outputs: C-01 results.
- Ownership boundaries: holds settings supplied by C-06; without C-06 it holds the defaults with no service.

### C-03 DSL Parser

- Responsibilities: map tokens to Options; clamp; decide which tokens are consumed.
- Inputs: class text and the prefix.
- Outputs: Options and consumed tokens.
- Ownership boundaries: the only component that knows token forms; does no URL work.

### C-04 JSX Transformer

- Responsibilities: find eligible elements and Class Literals in one file; remove consumed tokens; wrap `src` in a call to C-02.
- Inputs: one source file and the prefix.
- Outputs: rewritten source, or nothing when unchanged.
- Ownership boundaries: reads only the given file; never evaluates code or builds URLs.

### C-05 Settings

- Responsibilities: apply defaults and the precedence of options over the environment.
- Inputs: plugin options and environment values.
- Outputs: resolved settings.
- Ownership boundaries: the only component that interprets environment values.

### C-06 Host Plugin

- Responsibilities: connect C-02, C-04, and C-05 to the host; exclude files that are not Application Source; print the warning of ERR-001.
- Inputs: plugin options, host configuration, host file requests.
- Outputs: host hooks.
- Ownership boundaries: the only component that depends on the host.

## Responsibility Boundaries

- C-04 passes Options to C-02 and does not know settings other than the prefix.
- C-02 and C-04 do not decide eligibility of a `src` value; C-01 does.

## Data Flow

- Settings: options and environment -> C-05 -> C-06 -> C-02.
- Options: class text -> C-03 -> C-04 -> rewritten source -> C-02 -> C-01.

## Architectural Rules

- The direct function and rewritten source MUST use the same C-01.
- C-06 MUST resolve settings once per host start.

## Failure Boundaries

- An unset service is not an error; C-01 returns the original.
- A parse failure stops only the request or build that contains the file.

## Non-Goals

- Sharing state between files.
- Changing host settings beyond those needed to connect C-02.

## Architectural Invariants

- INV-01: The same value and Options give the same URL in every environment of the host.
- INV-02: A value that is not a Root Path is never changed by rewritten source.
- INV-03: A file without a recognized token is never changed.

## Resolved Decisions

- D-01 Rewriting an expression: the value is unknown at build time, so the URL is built during rendering.
- D-02 Base path: the host base describes build output, while data paths come from the server, so it is never added.
- D-03 Unset service: the original is used instead of an error, because Image Forge reads images from the deployed site and cannot reach a local one.
