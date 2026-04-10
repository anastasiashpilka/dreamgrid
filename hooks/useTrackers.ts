// State is now managed in TrackersContext so all screens share the same trackers array.
// This file re-exports the hook for backwards compatibility.
export { useTrackers } from '@/context/TrackersContext';
