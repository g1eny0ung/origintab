# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.8.2] - 2026-12-14

### Changed

- Speed up tab selection and single-group exports for large collections.

### Fixed

- Keep selected tabs in place if the destination group was deleted before the move.
- Preserve vertical bars (`|`) in URLs and titles when importing exported tabs.
- Keep the import dialog open with your text and error details so you can correct the input and retry.
- Show newly imported groups in the context menu immediately.
- Make the Chrome side panel shortcut toggle the panel independently in each window.

## [1.8.1] - 2026-12-04

### Fixed

- Keep batch actions reachable in narrow windows.
- Keep the move dialog open when moving selected tabs fails so you can retry.

## [1.8.0] - 2026-11-11

### Added

- Search saved tabs by title or URL. Restore, restore and preserve, or delete tabs from the search results. Choose the default restore action in Settings.

## [1.7.0] - 2026-09-10

### Added

- Support saving and restoring browser tab groups.
- Add a changelog dropdown to the main navigation.

## [1.6.0] - 2026-07-29

### Added

- Add popup and context menu actions to save the current tab together with all tabs to its left or right.

## [1.5.2] - 2026-07-24

### Changed

- Refine branding.

## [1.5.1] - 2026-07-20

## Changed

- Fallback to Google favicon service for tabs when they don't have a favicon.

### Fixed

- Optimize some styles.

## [1.5.0] - 2026-07-14

### Added

- Support more languages: es, fr, ja, ko, pt_BR, ru (Translated by GPT 5.6-Terra).

## [1.4.0] - 2026-07-11

### Added

- Now users can edit the title of a tab.

### Changed

- Add a custom confirmation dialog.

## [1.3.1] - 2026-05-09

### Changed

- Now users can toggle the side panel in Chrome.

## [1.3.0] - 2026-04-26

### Added

- Add a specific format for importing/exporting tabs with group information.

### Fixed

- Some minor bugs.

## [1.2.0] - 2026-04-20

### Added

- Add shortcuts for opening OriginTab in side panel.
- Now users can specify an existing group as the default group.

## [1.1.3] - 2026-04-16

### Added

- Support absolute time display.

## [1.1.2] - 2026-04-13

### Fixed

- Update the default shortcut for opening OriginTab to `Alt+R` to avoid conflict on Windows.

## [1.1.1] - 2026-04-08

### Added

- Add shortcuts for opening OriginTab, saving all tabs, and saving the current tab.

## [1.1.0] - 2026-04-05

### Added

- Global tab selection is now supported. You can select tabs across all groups, and then move, restore, or delete them.

### Changed

- Update localized content.
