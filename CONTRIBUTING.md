# Contributing to Plot Builder

Since the VS Code Microsoft API explicitly blocks any local extension publisher from executing unlisted code against memory, when testing locally during `F5` Debug Mode, you must actively toggle the Access Command inside the Command Palette to grant yourself local-execution capabilities:
1. `Jupyter: Manage Access To Jupyter Kernels` 
2. Select your debug task explicitly.
