import Post from "../models/post.model.js";
import User from "../models/user.model.js";
import {v2 as cloudinary} from "cloudinary"
import { deleteCloudinaryImage } from "../utils/cloudinaryImage.js";
import { canPermission } from "../utils/permissions.js"

const publishedPostFilter = {
  $or: [
    { isPublished: true },
    { isPublished: { $exists: false } },
  ],
}

const resolvePostImage = async (image) => {
  if (!image) return { image }
  if (typeof image !== "string") {
    return { error: "Image must be a valid image URL or uploaded image" }
  }

  if (/^data:image\/[\w.+-]+;base64,/i.test(image)) {
    const uploadImage = await cloudinary.uploader.upload(image)
    return { image: uploadImage.secure_url }
  }

  try {
    const imageUrl = new URL(image)
    if (!["http:", "https:"].includes(imageUrl.protocol)) throw new Error()
    return { image: imageUrl.toString() }
  } catch {
    return { error: "Image must be a valid HTTP or HTTPS URL" }
  }
}

export const createPost = async(req, res)=>{
  
  try {
    // 1. Destructuring post content from request body
    const {content, title, category} = req.body ;
    const requestedPublished = req.body.isPublished
    let {link} = req.body;
    let {image } = req.body;

    // 2. Get authenticated user ID and convert to String
    const userId = req.user._id.toString();

    // 3. The protectRoute middleware verifies the authenticated user.
    // 4. Validate post content required
    if(!title || !content){
      //TODO: also Check if the post contains image or not
      return res.status(400).json({
        error: "Title and content are required"
      })
    }
    if (requestedPublished !== undefined && typeof requestedPublished !== "boolean") {
      return res.status(400).json({ error: "isPublished must be true or false" })
    }
    if (requestedPublished === true && !canPermission(req.user, "blogs", "publish")) {
      return res.status(403).json({ error: "Publishing permission is required" })
    }
    if (image && !canPermission(req.user, "media", "create")) {
      return res.status(403).json({ error: "Media creation permission is required to add an image" })
    }
    if (image) {
      const resolvedImage = await resolvePostImage(image)
      if (resolvedImage.error) {
        return res.status(400).json({ error: resolvedImage.error })
      }
      image = resolvedImage.image
    }

    if (link) {
      try {
        const parsedLink = new URL(link)
        if (!["http:", "https:"].includes(parsedLink.protocol)) throw new Error()
        link = parsedLink.toString()
      } catch {
        return res.status(400).json({ error: "Link must be a valid HTTP or HTTPS URL" })
      }
    }

    // Create New Post
    const newPost = new Post({
      content, 
      title,
      category,
      author: userId,
      image,
      link,
      isPublished: requestedPublished ?? canPermission(req.user, "blogs", "publish"),
    })

    // Let's Save the post
    await newPost.save();

    // return created post
    return res.status(201).json(newPost)


  } catch (error) {
    console.error(`Error in Create Post Controller: ${error.message}`)
    return res.status(500).json({
      error: "Internal Server Error"
    })
  }
}


export const getAllPosts = async(req, res)=>{
  try {
    
    //. Fetch all the post 
    const posts = await Post.find(publishedPostFilter)
    .sort({createdAt: -1})
    .populate({path: "author", select: "-password"})

    //Check the result
    if (posts.length === 0){
      return res.status(200).json([])
    }

    //return posts
    return res.status(200).json(posts);

  } catch (error) {
    console.log(`Error in getAll Posts Controller: ${error.message}`)
    return res.status(500).json({
      error: "Internal Server Error"
    })
  }
}

export const getAdminPosts = async (req, res) => {
  try {
    const posts = await Post.find()
      .sort({ createdAt: -1 })
      .populate({ path: "author", select: "-password" })

    return res.status(200).json(posts)
  } catch (error) {
    console.error(`Error loading admin posts: ${error.message}`)
    return res.status(500).json({ error: "Unable to load posts" })
  }
}

export const getAdminPostById = async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId)
      .populate({ path: "author", select: "-password" })

    if (!post) return res.status(404).json({ error: "Post not found" })
    return res.status(200).json(post)
  } catch (error) {
    console.error(`Error loading admin post: ${error.message}`)
    return res.status(500).json({ error: "Unable to load post" })
  }
}

export const setPostPublished = async (req, res) => {
  try {
    const { postId } = req.params
    const { isPublished } = req.body

    if (typeof isPublished !== "boolean") {
      return res.status(400).json({ error: "isPublished must be true or false" })
    }

    const post = await Post.findById(postId)
    if (!post) return res.status(404).json({ error: "Post not found" })

    post.isPublished = isPublished
    await post.save()
    return res.status(200).json({ _id: post._id, isPublished: post.isPublished })
  } catch (error) {
    console.error(`Error updating post visibility: ${error.message}`)
    return res.status(500).json({ error: "Unable to update post visibility" })
  }
}


export const getPostById = async(req, res)=>{
  try {
    const post = await Post.findOne({
      _id: req.params.id,
      ...publishedPostFilter,
    })
    .populate({path: "author", select: "-password"})
    if(!post){
      return res.status(404).json({
        error: "Post not found"
      })
    }
    return res.status(200).json(post);

  } catch (error) {
    console.log(`Error in getPostById Controller: ${error.message}`)
    return res.status(500).json({
      error: "Internal Server Error"
    })
  }
}

export const updatePost = async(req, res)=>{
  try {
    // get post ID from the request parameters
    const {id} = req.params;
    // get new content for the post from the request body
    const {content, title, category} = req.body ;
    let {image, link} = req.body;

    // Find the post user's by ID
    const userId = req.user._id.toString();

    // Find the post by ID
    const post = await Post.findById(id);
    if(!post){
      return res.status(404).json({
        error: "Post not found"
      })
    }

    // Check if the authenticated user is the author of the post
    // validate updated: at least one field should be provided for update
    const hasUpdateField = ["content", "title", "category", "image", "link"]
      .some((field) => Object.hasOwn(req.body, field) && req.body[field] !== undefined)
    if (!hasUpdateField) {
      return res.status(400).json({
        error: "At least one field must be provided for update"
      })
    }

    if (Object.hasOwn(req.body, "image")) {
      const requiredMediaAction = image === null ? "delete" : "update"
      if (!canPermission(req.user, "media", requiredMediaAction)) {
        return res.status(403).json({ error: `Media ${requiredMediaAction} permission is required` })
      }
    }

    //New image upload handling
    if (image) {
      const resolvedImage = await resolvePostImage(image)
      if (resolvedImage.error) {
        return res.status(400).json({ error: resolvedImage.error })
      }
      image = resolvedImage.image
    }

    if (link) {
      try {
        const parsedLink = new URL(link)
        if (!["http:", "https:"].includes(parsedLink.protocol)) throw new Error()
        link = parsedLink.toString()
      } catch {
        return res.status(400).json({ error: "Link must be a valid HTTP or HTTPS URL" })
      }
    }

    // Update the post with new values
    const updatedPost = await Post.findByIdAndUpdate(
      id,
      { content, title, category, image, link },
      { new: true, runValidators: true }
    );

    return res.status(200).json(updatedPost);

  } catch (error) {
    console.log(`Error in updatePost Controller: ${error.message}`)
    return res.status(500).json({
      error: "Internal Server Error"
    })
  }
}

export const deletePost = async(req, res)=>{
  try {
    const post = await Post.findById(req.params.id);
    if(!post){
      return res.status(404).json({
        error: "Post not found"
      })
    }
    if (post.image && !canPermission(req.user, "media", "delete")) {
      return res.status(403).json({
        error: "Media delete permission is required to remove a post with a cover image"
      })
    }
    
    //let's delete the post
    await deleteCloudinaryImage(post.image)
    await Post.findByIdAndDelete(req.params.id);
    return res.status(200).json({
      error: "Post deleted successfully"
    })

 } catch (error) {
    console.log(`Error in delete post Controller: ${error.message}`)
    return res.status(500).json({
      error: "Internal Server Error"
    })
  }
}


export const getUserPosts = async(req, res)=>{
  try {
   const {username} = req.params;
   const user = await User.findOne({username});
   if(!user){
    return res.status(404).json({
      error: "User not found"
    })
   }
  const posts = await Post.find({ author: user._id, ...publishedPostFilter })
    .sort({createdAt: -1})
    .populate({path: "author", select: "-password"})

  res.status(200).json(posts);
  } catch (error) {
    console.log(`Error in getUsers post Controller: ${error.message}`)
    return res.status(500).json({
      error: "Internal Server Error"
    })
  }
}







