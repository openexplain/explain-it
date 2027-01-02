# 145. A custom icon on the object

## Context

Decision 108 gave each kind a shape. Services with different icons could
still look like identical racks, and external providers like identical globes.
The only clue was a small symbol on top or next to the name.

## Decision

Keep the original objects and the icon names in the file. A service or an
external node with another icon gets a solid silhouette, raised strokes
or a tile. A closed contour must be large enough to represent the icon.
For fine lines and unfamiliar paths, the tile preserves the drawing.
Other kinds carry the symbol on the front or, for fine detail, in the tag.

Build local geometry from the bundled Lucide drawing when needed. Share it
at one angle across routing, framing and placement. Placement, colouring
and gradient identifiers belong to each instance. The lookup table belongs
to one build. Playback moves the finished object.

Routes and labels use the outline at full lift. Checks measure at rest.
A straight line that passes behind another object can bend around it
when there is room. Only its displayed route changes.
For layers translated in a straight line the convex hull of the two ends
encloses the intervening layers. The platform and saved positions stay put.
Replaying an existing file can change its appearance and the placement of
labels and connectors. No migration is needed.

## Alternatives

A separate 3D asset per symbol would grow the player and require a drawing
for every new icon. Fetching assets on demand would break the offline page
from decision 135. Extruding every line closes the gaps in dense icons.
The development gallery compares the choices at two sizes and three angles.
