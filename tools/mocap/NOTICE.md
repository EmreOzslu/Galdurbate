# Motion capture source

The data used in this project was obtained from mocap.cs.cmu.edu.
The database was created with funding from NSF EIA-0196217.

The base motions are human performances from the [Carnegie Mellon University
Graphics Lab Motion Capture Database](https://mocap.cs.cmu.edu/). The source
allows inclusion in commercially sold products but not direct resale of the
motion data, including converted forms. Embedded adapted game animation is
distinct from a standalone motion asset pack.

The BVH format conversion is by Bruce Hahne, as documented by [CMU](https://mocap.cs.cmu.edu/resources.php).
Source retrieval used the [una-dinosauria archive](https://github.com/una-dinosauria/cmu-mocap/tree/09a07f54f3bbb58797325f009282d0b2048a2871).
The manifest preserves source IDs and hashes. Keep downloaded BVH files outside
the game/web release. Motion selection does not imply that the performers are
distinct people; CMU cautions that the same performer may have multiple subject IDs.
Toe and hand channels can be noisy, and finger and thumb motion was not captured.
